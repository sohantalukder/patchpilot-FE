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
  it("shows this month's usage by app with a link to billing, and apps that stopped reporting", async () => {
    reply("GetMe", ok({ identityId: "i1" }));
    reply("GetOrganization", ok({ organization: { id: "o1", name: "Acme", myRole: "ROLE_OWNER" } }));
    reply("ListApps", ok({ apps: [{ id: "a1", name: "Shop" }] }));
    reply("ListMembers", ok({ members: [] }));
    reply("ListSilentApps", ok({ apps: [{ appId: "a1", name: "Shop", lastReportTime: "2026-12-24T10:00:00Z" }] }));
    reply("GetUsage", ok({ plan: { name: "Free", monthlyActivations: 5000, maxApps: 2 }, activationsUsed: "4200", appsUsed: 1, byApp: [{ appId: "a1", activations: "4200" }], resetTime: "2027-01-01T00:00:00Z" }));
    renderWithClient(
      <SessionGate returnTo="/orgs/o1">
        <OrganizationDetail orgId="o1" />
      </SessionGate>,
    );
    expect(await screen.findByText("4,200", { selector: ".text-2xl" })).toBeTruthy();
    expect(screen.getByText(/of 5,000 activations on Free/)).toBeTruthy();
    expect(screen.getByRole("meter", { name: "Activations used this month" }).getAttribute("aria-valuenow")).toBe("4200");
    expect(screen.getByText("1 of 2 apps")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Plan and usage" }).getAttribute("href")).toBe("/orgs/o1/settings/billing");
    expect(await screen.findByText("An app with a live rollout stopped reporting.")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "Shop" }).some((l) => l.getAttribute("href") === "/orgs/o1/apps/a1/insights")).toBe(true);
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
