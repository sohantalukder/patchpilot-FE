import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { DeploymentDetail } from "./deployment-detail";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const id = "0190a000-0000-7000-8000-000000000301";
const digest = "e".repeat(64);
const base = {
  id, platform: "PLATFORM_ANDROID", runtimeId: "rt1", channel: "production", updateId: "0190a000-0000-7000-8000-000000000201",
  maxBasisPoints: 2500, approvalRequired: true, approvalDigest: digest, createTime: "2026-12-25T10:00:00Z",
};
const path = `/orgs/o1/apps/a1/deployments/${id}`;
const render = () => renderWithClient(<DeploymentDetail orgId="o1" appId="a1" deploymentId={id} path={path} />);

describe("DeploymentDetail", () => {
  it("approves exactly the reviewed request", async () => {
    reply("GetDeployment", ok({ deployment: { ...base, state: "DEPLOYMENT_STATE_AWAITING_APPROVAL" }, approvalRequest: '{"channel":"production","maxBasisPoints":2500}' }));
    reply("DecideDeployment", ok({ deployment: { ...base, state: "DEPLOYMENT_STATE_APPROVED" } }));
    render();
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));
    await vi.waitFor(() => expect(bodies.DecideDeployment?.[0]).toMatchObject({ deploymentId: id, approvalDigest: digest, approve: true }));
    expect(screen.getByText(/"maxBasisPoints": 2500/)).toBeTruthy();
  });

  it("asks for a fresh sign-in when the API wants step-up", async () => {
    reply("GetDeployment", ok({ deployment: { ...base, state: "DEPLOYMENT_STATE_AWAITING_APPROVAL" }, approvalRequest: "{}" }));
    reply("DecideDeployment", { status: 400, body: { code: "failed_precondition", message: "sign in again to confirm this action (step-up)" } });
    render();
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));
    const again = await screen.findByRole("link", { name: "Sign in again" });
    expect(again.getAttribute("href")).toBe(`/api/v1/auth/login?returnTo=${encodeURIComponent(path)}&reauth=true`);
    expect(document.body.textContent).not.toContain("step-up)");
  });

  it("doesn't offer the requester an approve button", async () => {
    reply("GetDeployment", ok({ deployment: { ...base, state: "DEPLOYMENT_STATE_AWAITING_APPROVAL", requestedByMe: true }, approvalRequest: "{}" }));
    render();
    expect(await screen.findByText(/another member must approve it/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  });

  it("prepares a step within the approved maximum and shows how to sign it", async () => {
    const active = { ...base, state: "DEPLOYMENT_STATE_ACTIVE", currentBasisPoints: 1000, latestGeneration: "1" };
    reply("GetDeployment", ok({ deployment: active, steps: [{ id: "s1", generation: "1", action: "activate", basisPoints: 1000, published: true, expireTime: "2027-03-25T10:00:00Z" }] }),
      ok({ deployment: active, steps: [
        { id: "s2", generation: "2", action: "activate", basisPoints: 2500, published: false, expireTime: "2027-03-25T11:00:00Z" },
        { id: "s1", generation: "1", action: "activate", basisPoints: 1000, published: true, expireTime: "2027-03-25T10:00:00Z" },
      ] }));
    reply("PrepareStep", ok({ step: { id: "s2", generation: "2", action: "activate", basisPoints: 2500 } }));
    render();
    const field = await screen.findByLabelText("Next rollout (%)");
    fireEvent.change(field, { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "Prepare step" }));
    expect(await screen.findByText("The approval covers at most 25%.")).toBeTruthy();
    expect(bodies.PrepareStep).toBeUndefined();
    fireEvent.change(field, { target: { value: "25" } });
    fireEvent.click(screen.getByRole("button", { name: "Prepare step" }));
    await vi.waitFor(() => expect(bodies.PrepareStep?.[0]).toMatchObject({ deploymentId: id, basisPoints: 2500 }));
    expect(await screen.findByText(`patchpilot deploy sign ${id} --key <deployment key>`)).toBeTruthy();
    expect(screen.getByText("Waiting for signature")).toBeTruthy();
  });

  it("pauses an active deployment", async () => {
    reply("GetDeployment", ok({ deployment: { ...base, state: "DEPLOYMENT_STATE_ACTIVE" } }));
    reply("PauseDeployment", ok({ deployment: { ...base, state: "DEPLOYMENT_STATE_PAUSED" } }));
    render();
    fireEvent.click(await screen.findByRole("button", { name: "Pause" }));
    await vi.waitFor(() => expect(bodies.PauseDeployment?.[0]).toMatchObject({ deploymentId: id }));
  });

  it("names a data deployment by revision and schema, links to the Data page and has no guardrail", async () => {
    const data = { ...base, updateId: "", runtimeId: "", approvalRequired: false, track: "DEPLOYMENT_TRACK_DATA", revisionNumber: 3, schema: { name: "app-config", major: 1 } };
    reply("GetDeployment", ok({ deployment: { ...data, state: "DEPLOYMENT_STATE_ACTIVE" } }));
    render();
    expect((await screen.findByRole("heading", { level: 1 })).textContent).toContain("production · Android · Revision #3");
    expect(screen.getByText("Data")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Revision #3" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/data?tab=revisions");
    expect(screen.getByText("app-config@1")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Guardrail" })).toBeNull();
  });

  it("shows PatchPilot's hold and offers withdraw but not resume", async () => {
    const hold = { staffName: "Sia from PatchPilot", reason: "Crash reports spiking after this update", holdTime: "2026-12-25T11:00:00Z" };
    reply("GetDeployment", ok({ deployment: { ...base, state: "DEPLOYMENT_STATE_PAUSED", hold } }));
    render();
    expect(await screen.findByText("PatchPilot is holding this deployment paused")).toBeTruthy();
    expect(screen.getByText("Crash reports spiking after this update")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Resume" })).toBeNull();
    expect(screen.getByRole("button", { name: "Withdraw" })).toBeTruthy();
  });
});
