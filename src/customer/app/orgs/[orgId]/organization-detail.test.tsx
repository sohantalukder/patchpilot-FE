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
  renderWithClient(
    <SessionGate returnTo="/orgs/o1">
      <OrganizationDetail orgId="o1" />
    </SessionGate>,
  );
}

describe("OrganizationDetail", () => {
  it("shows the organization and lets owners register apps", async () => {
    signedInAs("ROLE_OWNER");
    expect(await screen.findByRole("heading", { level: 1, name: "Acme" })).toBeTruthy();
    expect(screen.getByText("Your role:").nextElementSibling?.textContent).toBe("Owner");
    expect(await screen.findByRole("button", { name: "Register app" })).toBeTruthy();
  });

  it("gives a developer the apps without admin tools or their data", async () => {
    signedInAs("ROLE_DEVELOPER");
    expect(await screen.findByText(/An owner or admin registers apps/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Register app" })).toBeNull();
    expect(calls).not.toContain("ListInvitations");
    expect(calls).not.toContain("ListApiTokens");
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
