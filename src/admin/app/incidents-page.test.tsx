import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { IncidentsPage } from "./incidents-page";
import { SessionGate } from "./session-gate";
import { bodies, calls, ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const org = "0194f1c2-7a00-7000-8000-000000000001";
const dep = "0194f1c2-7a00-7000-8000-000000000301";
const open = { id: "h1", organizationId: org, deploymentId: dep, staffName: "Olu", reason: "Crash reports spiking after this update", holdTime: "2026-12-25T11:00:00Z" };

function render(roles: string[], holds: unknown[] = [open]) {
  reply("GetMe", ok({ identityId: "s1", email: "s@patchpilot.test", displayName: "Staff", roles }));
  reply("ListHolds", ok({ holds }));
  renderWithClient(
    <SessionGate returnTo="/incidents">
      <IncidentsPage />
    </SessionGate>,
  );
}

describe("IncidentsPage", () => {
  it("lets operations hold a deployment after confirming, but not release", async () => {
    reply("HoldDeployment", ok({ holdId: "h2" }));
    render(["STAFF_ROLE_OPERATIONS"]);
    fireEvent.change(await screen.findByLabelText("Organization ID"), { target: { value: org } });
    fireEvent.change(screen.getByLabelText("Deployment ID"), { target: { value: dep } });
    fireEvent.change(screen.getByLabelText(/^Reason/), { target: { value: "Crash reports spiking after this update" } });
    fireEvent.click(screen.getByRole("button", { name: "Hold deployment" }));
    fireEvent.click(screen.getByRole("button", { name: "Hold it paused now" }));
    await vi.waitFor(() => expect(bodies.HoldDeployment?.[0]).toEqual({ organizationId: org, deploymentId: dep, reason: "Crash reports spiking after this update" }));
    expect(await screen.findByText("Holding")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Release" })).toBeNull();
  });

  it("lets security release with a note", async () => {
    reply("ReleaseHold", ok({}));
    render(["STAFF_ROLE_SECURITY"]);
    const release = await screen.findByRole("button", { name: "Release" });
    expect((release as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Why it is safe to release"), { target: { value: "Fixed in update 13" } });
    fireEvent.click(release);
    await vi.waitFor(() => expect(bodies.ReleaseHold?.[0]).toEqual({ holdId: "h1", note: "Fixed in update 13" }));
  });

  it("explains a deployment that can't be held", async () => {
    reply("HoldDeployment", { status: 404, body: { code: "not_found", message: "x" } });
    render(["STAFF_ROLE_SECURITY"], []);
    fireEvent.change(await screen.findByLabelText("Organization ID"), { target: { value: org } });
    fireEvent.change(screen.getByLabelText("Deployment ID"), { target: { value: dep } });
    fireEvent.change(screen.getByLabelText(/^Reason/), { target: { value: "Crash reports spiking after this update" } });
    fireEvent.click(screen.getByRole("button", { name: "Hold deployment" }));
    fireEvent.click(screen.getByRole("button", { name: "Hold it paused now" }));
    expect(await screen.findByText(/No active deployment with those IDs/)).toBeTruthy();
  });

  it("keeps support and billing staff out without calling the API", async () => {
    reply("GetMe", ok({ identityId: "s2", email: "b@patchpilot.test", displayName: "Bill", roles: ["STAFF_ROLE_BILLING", "STAFF_ROLE_SUPPORT"] }));
    renderWithClient(
      <SessionGate returnTo="/incidents">
        <IncidentsPage />
      </SessionGate>,
    );
    expect(await screen.findByText("Security, operations and staff admins only.")).toBeTruthy();
    expect(calls).not.toContain("ListHolds");
  });
});
