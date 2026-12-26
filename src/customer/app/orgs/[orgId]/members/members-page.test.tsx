import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "../../../session-gate";
import { calls, ok, renderWithClient, reply, resetApi, choose, openSelect } from "../../../test-utils";
import { MembersPage } from "./members-page";

vi.mock("../../../api", async () => ({ api: (await import("../../../test-utils")).testApi }));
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
  renderWithClient(
    <SessionGate returnTo="/orgs/o1/members">
      <MembersPage orgId="o1" />
    </SessionGate>,
  );
}

describe("MembersPage", () => {
  it("gives owners member controls and invitations", async () => {
    signedInAs("i1", "ROLE_OWNER");
    expect(await screen.findByRole("heading", { level: 1, name: "Members" })).toBeTruthy();
    expect(await screen.findByLabelText("Role for Bo")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Pending invitations" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Invite people" }).getAttribute("href")).toBe("#invite");
    expect(screen.getByRole("button", { name: "Leave" })).toBeTruthy();
  });

  it("shows members read-only to a developer and never asks for invitations", async () => {
    signedInAs("i2", "ROLE_DEVELOPER");
    expect(await screen.findByText("Ana")).toBeTruthy();
    expect(screen.queryByLabelText("Role for Ana")).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Pending invitations" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Invite people" })).toBeNull();
    expect(calls).not.toContain("ListInvitations");
  });

  it("does not let an admin edit an owner", async () => {
    signedInAs("i3", "ROLE_ADMIN");
    expect(await screen.findByLabelText("Role for Bo")).toBeTruthy();
    expect(screen.queryByLabelText("Role for Ana")).toBeNull();
    openSelect(screen.getByLabelText("Role for Bo"));
    expect(await screen.findByRole("option", { name: "Admin" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "Owner" })).toBeNull();
  });

  it("changes a role and explains the final-owner refusal", async () => {
    signedInAs("i3", "ROLE_OWNER");
    reply("ChangeMemberRole", ok());
    await choose(await screen.findByLabelText("Role for Bo"), "Viewer");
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
});
