import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../session-gate";
import { calls, ok, renderWithClient, reply, resetApi } from "../../test-utils";
import { OrganizationDetail } from "./organization-detail";

vi.mock("../../api", async () => ({ api: (await import("../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function signedInAs(myRole: string) {
  reply("GetMe", ok({ identityId: "i1", email: "me@example.com", displayName: "Me" }));
  reply("GetOrganization", ok({ organization: { id: "o1", name: "Acme", myRole } }));
  reply("ListApps", ok({}));
  reply("ListMembers", ok({ members: [{ id: "m1" }, { id: "m2" }] }));
  reply("GetUsage", ok({ plan: { code: "free", name: "Free", monthlyActivations: 5000, maxApps: 2, seats: 3 }, month: "2026-12", activationsUsed: "5001",
    overLimitTime: new Date().toISOString(), restrictTime: new Date(Date.now() - 86400_000).toISOString(), seatsUsed: 2, resetTime: "2027-01-01T00:00:00Z" }));
  renderWithClient(
    <SessionGate returnTo="/orgs/o1">
      <OrganizationDetail orgId="o1" />
    </SessionGate>,
  );
}

describe("OrganizationDetail", () => {
  it("shows a quota line near the limit and no usage panel", async () => {
    reply("GetMe", ok({ identityId: "i1" }));
    reply("GetOrganization", ok({ organization: { id: "o1", name: "Acme", myRole: "ROLE_OWNER" } }));
    reply("ListApps", ok({}));
    reply("ListMembers", ok({ members: [] }));
    reply("GetUsage", ok({ plan: { name: "Free", monthlyActivations: 5000 }, activationsUsed: "4200", resetTime: "2027-01-01T00:00:00Z" }));
    renderWithClient(
      <SessionGate returnTo="/orgs/o1">
        <OrganizationDetail orgId="o1" />
      </SessionGate>,
    );
    expect(await screen.findByText("4,200 of 5,000 activations")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Plan and usage" }).getAttribute("href")).toBe("/orgs/o1/settings/billing");
    expect(screen.queryByRole("meter")).toBeNull();
  });

  it("shows the organization and lets owners register apps", async () => {
    signedInAs("ROLE_OWNER");
    expect(await screen.findByRole("heading", { level: 1, name: /Acme/ })).toBeTruthy();
    expect(await screen.findByText("Owner · 0 apps · 2 members")).toBeTruthy();
    expect(await screen.findByRole("button", { name: "Register app" })).toBeTruthy();
    expect(screen.getByText("New updates are on hold until next month.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Change plan" }).getAttribute("href")).toBe("/orgs/o1/settings/billing");
  });

  it("gives a developer the apps without admin tools or their data", async () => {
    signedInAs("ROLE_DEVELOPER");
    expect(await screen.findByText(/An owner or admin registers apps/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Register app" })).toBeNull();
    expect(calls).not.toContain("ListInvitations");
    expect(calls).not.toContain("ListApiTokens");
    expect(await screen.findByText(/An owner or billing member can change the plan/)).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Plan and usage" })).toBeNull();
    expect(calls).not.toContain("GetBilling");
  });

  it("says not found for an organization the caller can't see", async () => {
    reply("GetMe", ok({ identityId: "i9" }));
    reply("GetOrganization", { status: 404, body: { code: "not_found", message: "not found" } });
    renderWithClient(
      <SessionGate returnTo="/orgs/x">
        <OrganizationDetail orgId="x" />
      </SessionGate>,
    );
    expect(await screen.findByRole("heading", { name: "Organization not found" })).toBeTruthy();
  });
});
