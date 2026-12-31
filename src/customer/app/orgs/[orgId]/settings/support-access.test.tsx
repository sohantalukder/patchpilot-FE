import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, choose, ok, renderWithClient, reply, resetApi } from "../../../test-utils";
import { SupportAccess } from "./support-access";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const asked = "2026-12-25T10:00:00Z";
const requested = { id: "g1", staffName: "Sam from support", purpose: "Checking why the Android rollout paused", status: "requested", requestTime: asked };
const active = { ...requested, id: "g2", status: "active", expireTime: "2026-12-25T14:00:00Z" };

describe("SupportAccess", () => {
  it("lets an owner allow a request for a chosen time", async () => {
    reply("ListGrants", ok({ grants: [requested] }));
    reply("ApproveGrant", ok({}));
    renderWithClient(<SupportAccess orgId="o1" isOwner />);
    expect(await screen.findByText("Checking why the Android rollout paused")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Copy organization ID" })).toBeTruthy();
    await choose(screen.getByRole("combobox", { name: "Allow for" }), "24 hours");
    fireEvent.click(screen.getByRole("button", { name: "Allow access" }));
    await vi.waitFor(() => expect(bodies.ApproveGrant?.[0]).toEqual({ organizationId: "o1", grantId: "g1", hours: 24 }));
  });

  it("asks an owner with an old sign-in to sign in again", async () => {
    reply("ListGrants", ok({ grants: [requested] }));
    reply("DeclineGrant", { status: 400, body: { code: "failed_precondition", message: "x" } });
    renderWithClient(<SupportAccess orgId="o1" isOwner />);
    fireEvent.click(await screen.findByRole("button", { name: "Decline" }));
    expect((await screen.findByRole("link", { name: "sign in again" })).getAttribute("href")).toContain("reauth=true");
  });

  it("shows an admin the request without letting them decide, and lets them end active access", async () => {
    reply("ListGrants", ok({ grants: [requested, active] }));
    reply("RevokeGrant", ok({}));
    renderWithClient(<SupportAccess orgId="o1" isOwner={false} />);
    expect(await screen.findByText("Waiting for an owner to allow or decline.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Allow access" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Revoke" }));
    fireEvent.click(screen.getByRole("button", { name: "End access now" }));
    await vi.waitFor(() => expect(bodies.RevokeGrant?.[0]).toEqual({ organizationId: "o1", grantId: "g2" }));
  });

  it("says when there are no requests", async () => {
    reply("ListGrants", ok({ grants: [] }));
    renderWithClient(<SupportAccess orgId="o1" isOwner />);
    expect(await screen.findByText("No support requests.")).toBeTruthy();
  });
});
