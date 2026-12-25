import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Role } from "@patchpilot/api/customer";

import { calls, ok, renderWithClient, reply, resetApi, openSelect } from "../../test-utils";
import { Invitations } from "./invitations";
import { invitationLink } from "./invite-form";

vi.mock("../../api", async () => ({ api: (await import("../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const token = "T".repeat(43);
const pending = { id: "v1", email: "cy@example.com", role: "ROLE_QA", expireTime: "2026-12-31T00:00:00Z" };

describe("Invitations", () => {
  it("puts the token in the link fragment", () => {
    expect(invitationLink("http://127.0.0.1:3000", token)).toBe(`http://127.0.0.1:3000/invitations/accept#token=${token}`);
  });

  it("validates before calling the API", async () => {
    reply("ListInvitations", ok({ invitations: [] }));
    renderWithClient(<Invitations orgId="o1" myRole={Role.ADMIN} />);
    fireEvent.click(await screen.findByRole("button", { name: "Create invitation" }));
    expect(screen.getByText("Enter the email address to invite.")).toBeTruthy();
    expect(calls).not.toContain("CreateInvitation");
  });

  it("says the plan's seats are full instead of a generic failure", async () => {
    reply("ListInvitations", ok({ invitations: [] }));
    reply("CreateInvitation", { status: 409, body: { code: "aborted", message: "quota exceeded: internal detail" } });
    renderWithClient(<Invitations orgId="o1" myRole={Role.OWNER} />);
    fireEvent.change(await screen.findByLabelText("Email address"), { target: { value: "cy@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Create invitation" }));
    expect(await screen.findByText(/All of your plan's seats are taken/)).toBeTruthy();
    expect(document.body.textContent).not.toContain("internal detail");
  });

  it("offers no owner role and defaults to viewer", async () => {
    reply("ListInvitations", ok({ invitations: [] }));
    renderWithClient(<Invitations orgId="o1" myRole={Role.OWNER} />);
    const role = await screen.findByLabelText("Role");
    expect(role.textContent).toBe("Viewer");
    openSelect(role);
    expect(await screen.findByRole("option", { name: "Admin" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "Owner" })).toBeNull();
  });

  it("shows the link once, then lists the invitation", async () => {
    reply("ListInvitations", ok({ invitations: [] }), ok({ invitations: [pending] }));
    reply("CreateInvitation", ok({ invitation: pending, token }));
    renderWithClient(<Invitations orgId="o1" myRole={Role.OWNER} />);
    fireEvent.change(await screen.findByLabelText("Email address"), { target: { value: "cy@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Create invitation" }));
    const link = (await screen.findByLabelText("Invitation link")) as HTMLInputElement;
    expect(link.value).toBe(`${window.location.origin}/invitations/accept#token=${token}`);
    expect(await screen.findByText("cy@example.com", { selector: "li p" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByLabelText("Invitation link")).toBeNull();
    expect(document.body.textContent).not.toContain(token);
  });

  it("revokes after confirmation", async () => {
    reply("ListInvitations", ok({ invitations: [pending] }), ok({ invitations: [] }));
    reply("RevokeInvitation", ok());
    renderWithClient(<Invitations orgId="o1" myRole={Role.ADMIN} />);
    fireEvent.click(await screen.findByRole("button", { name: "Revoke" }));
    fireEvent.click(screen.getByRole("button", { name: "Revoke for cy@example.com" }));
    expect(await screen.findByText("No pending invitations.")).toBeTruthy();
    expect(calls).toContain("RevokeInvitation");
  });
});
