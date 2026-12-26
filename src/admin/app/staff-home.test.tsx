import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionGate } from "./session-gate";
import { StaffHome } from "./staff-home";
import { StaffRolesPage } from "./staff-roles-page";
import { bodies, calls, ok, renderWithClient, reply, resetApi, signedOut, unavailable, choose, openSelect } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const admin = { identityId: "s1", email: "ada@patchpilot.test", displayName: "Ada", roles: ["STAFF_ROLE_STAFF_ADMIN"] };
const bob = { identityId: "s2", email: "bob@patchpilot.test", displayName: "Bob", roles: ["STAFF_ROLE_SUPPORT"], lastLoginTime: "2026-12-20T10:00:00Z" };

function renderHome() {
  renderWithClient(
    <SessionGate returnTo="/">
      <StaffHome />
    </SessionGate>,
  );
}

function renderStaff() {
  renderWithClient(
    <SessionGate returnTo="/staff">
      <StaffRolesPage />
    </SessionGate>,
  );
}

function asAdmin() {
  reply("GetMe", ok(admin));
  reply("ListStaff", ok({ staff: [admin, bob] }));
  renderStaff();
}

describe("staff console", () => {
  it("offers staff sign-in when there is no staff session", async () => {
    reply("GetMe", signedOut);
    renderHome();
    expect(await screen.findByRole("heading", { name: "Staff sign-in" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/api/v1/auth/login?returnTo=%2F");
  });

  it("treats an outage as an error without raw text", async () => {
    reply("GetMe", unavailable);
    renderHome();
    expect(await screen.findByText("We couldn't load your staff account.", {}, { timeout: 5000 })).toBeTruthy();
    expect(document.body.textContent).not.toContain("10.0.0.5");
  });

  it("explains a refused origin instead of calling it an outage", async () => {
    reply("GetMe", { status: 403, body: { code: "permission_denied", message: "request origin not allowed" } });
    renderHome();
    expect(await screen.findByText("This address isn't accepted by the API.")).toBeTruthy();
    expect(screen.queryByText("We couldn't load your staff account.")).toBeNull();
  });

  it("explains an account with no roles and never lists staff", async () => {
    reply("GetMe", ok({ identityId: "s3", displayName: "New" }));
    renderHome();
    expect(await screen.findByText(/You have no staff roles yet/)).toBeTruthy();
    expect(calls).not.toContain("ListStaff");
  });

  it("shows support staff their role but not staff management", async () => {
    reply("GetMe", ok(bob));
    renderHome();
    expect(await screen.findByText("Support")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Staff roles/ })).toBeNull();
    expect(calls).not.toContain("ListStaff");
  });

  it("points a staff admin from the overview to staff roles without loading the list", async () => {
    reply("GetMe", ok(admin));
    renderHome();
    expect((await screen.findByRole("link", { name: /Staff roles/ })).getAttribute("href")).toBe("/staff");
    expect(calls).not.toContain("ListStaff");
  });

  it("tells a non-admin that staff roles are for staff admins, without asking the API", async () => {
    reply("GetMe", ok(bob));
    renderStaff();
    expect(await screen.findByText("Staff admins only.")).toBeTruthy();
    expect(calls).not.toContain("ListStaff");
  });

  it("lets a staff admin manage others but never their own roles", async () => {
    asAdmin();
    const own = await screen.findByRole("list", { name: "Roles of Ada" });
    expect(within(own).queryByRole("button", { name: /Revoke/ })).toBeNull();
    expect(screen.queryAllByLabelText("Grant a role")).toHaveLength(1);
    const bobs = screen.getByRole("list", { name: "Roles of Bob" });
    expect(within(bobs).getByRole("button", { name: "Revoke Support" })).toBeTruthy();
    openSelect(screen.getByLabelText("Grant a role"));
    expect(await screen.findByRole("option", { name: "Billing" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "Support" })).toBeNull();
  });

  it("grants a role and refreshes", async () => {
    asAdmin();
    reply("ListStaff", ok({ staff: [admin, bob] }), ok({ staff: [admin, { ...bob, roles: ["STAFF_ROLE_SUPPORT", "STAFF_ROLE_BILLING"] }] }));
    reply("GrantStaffRole", ok());
    await choose(await screen.findByLabelText("Grant a role"), "Billing");
    fireEvent.click(screen.getByRole("button", { name: "Grant" }));
    expect(await within(screen.getByRole("list", { name: "Roles of Bob" })).findByText("Billing")).toBeTruthy();
  });

  it("asks for a fresh sign-in when the API wants step-up", async () => {
    asAdmin();
    reply("RevokeStaffRole", { status: 400, body: { code: "failed_precondition", message: "reauthentication required" } });
    const bobs = await screen.findByRole("list", { name: "Roles of Bob" });
    fireEvent.click(within(bobs).getByRole("button", { name: "Revoke Support" }));
    fireEvent.click(within(bobs).getByRole("button", { name: "Revoke" }));
    const again = await screen.findByRole("link", { name: "Sign in again" });
    expect(again.getAttribute("href")).toBe("/api/v1/auth/login?returnTo=%2Fstaff&reauth=true");
    expect(document.body.textContent).not.toContain("reauthentication required");
  });

  it("ends another staff member's sessions after a confirmation, never offered on your own row", async () => {
    asAdmin();
    reply("EndStaffSessions", ok());
    await screen.findByRole("list", { name: "Roles of Bob" });
    expect(screen.getAllByRole("button", { name: "End sessions" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "End sessions" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign Bob out everywhere" }));
    expect(await screen.findByText("Signed out everywhere.")).toBeTruthy();
    expect(bodies.EndStaffSessions?.[0]).toMatchObject({ identityId: bob.identityId });
  });
});
