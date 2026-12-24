import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../session-gate";
import { calls, ok, renderWithClient, reply, resetApi } from "../../test-utils";
import { OrganizationDetail } from "./organization-detail";

vi.mock("../../api", async () => ({ api: (await import("../../test-utils")).testApi }));
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  resetApi();
  push.mockReset();
});
afterEach(cleanup);

const ana = { id: "m1", identityId: "i1", role: "ROLE_OWNER", email: "ana@example.com", displayName: "Ana" };
const bo = { id: "m2", identityId: "i2", role: "ROLE_DEVELOPER", email: "bo@example.com", displayName: "Bo" };

function signedInAs(identityId: string, myRole: string) {
  reply("GetMe", ok({ identityId, email: "me@example.com", displayName: "Me" }));
  reply("GetOrganization", ok({ organization: { id: "o1", name: "Acme", myRole } }));
  reply("ListMembers", ok({ members: [ana, bo] }));
  reply("ListInvitations", ok({ invitations: [] }));
  reply("ListApiTokens", ok({}));
  reply("ListApps", ok({}));
  renderWithClient(
    <SessionGate returnTo="/orgs/o1">
      <OrganizationDetail orgId="o1" />
    </SessionGate>,
  );
}

describe("OrganizationDetail", () => {
  it("gives owners settings, member controls and invitations", async () => {
    signedInAs("i1", "ROLE_OWNER");
    expect(await screen.findByRole("heading", { name: "Acme" })).toBeTruthy();
    expect(screen.getByLabelText("Organization name")).toBeTruthy();
    expect(await screen.findByLabelText("Role for Bo")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Invitations" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "API tokens" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Leave" })).toBeTruthy();
  });

  it("shows members read-only to a developer and never asks for invitations", async () => {
    signedInAs("i2", "ROLE_DEVELOPER");
    expect(await screen.findByText("Ana")).toBeTruthy();
    expect(screen.queryByLabelText("Role for Ana")).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Invitations" })).toBeNull();
    expect(calls).not.toContain("ListInvitations");
    expect(calls).not.toContain("ListApiTokens");
    expect(screen.queryByRole("heading", { name: "API tokens" })).toBeNull();
  });

  it("does not let an admin edit an owner", async () => {
    signedInAs("i3", "ROLE_ADMIN");
    expect(await screen.findByLabelText("Role for Bo")).toBeTruthy();
    expect(screen.queryByLabelText("Role for Ana")).toBeNull();
    expect(within(screen.getByLabelText("Role for Bo")).queryByRole("option", { name: "Owner" })).toBeNull();
  });

  it("changes a role and explains the final-owner refusal", async () => {
    signedInAs("i3", "ROLE_OWNER");
    reply("ChangeMemberRole", ok());
    fireEvent.change(await screen.findByLabelText("Role for Bo"), { target: { value: "7" } });
    await vi.waitFor(() => expect(calls).toContain("ChangeMemberRole"));

    reply("RemoveMember", { status: 400, body: { code: "failed_precondition", message: "final owner" } });
    const row = screen.getByText("Ana").closest("li")!;
    fireEvent.click(within(row).getByRole("button", { name: "Remove" }));
    fireEvent.click(within(row).getByRole("button", { name: "Remove Ana" }));
    expect(await within(row).findByText(/must keep at least one owner/)).toBeTruthy();
  });

  it("leaves the organization and goes back to the list", async () => {
    signedInAs("i2", "ROLE_DEVELOPER");
    reply("RemoveMember", ok());
    fireEvent.click(await screen.findByRole("button", { name: "Leave" }));
    fireEvent.click(screen.getByRole("button", { name: "Leave organization" }));
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/"));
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
