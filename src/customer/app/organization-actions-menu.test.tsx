import { cleanup, fireEvent, screen } from "@testing-library/react";
import { Role, type Organization } from "@patchpilot/api/customer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithClient, resetApi } from "./test-utils";
import { OrganizationActionsMenu } from "./organization-actions-menu";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

function openMenu(myRole: Role) {
  renderWithClient(<OrganizationActionsMenu org={{ id: "o1", name: "Acme", myRole } as Organization} />);
  const trigger = screen.getByRole("button", { name: "Actions for Acme" });
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: "mouse" });
}

describe("OrganizationActionsMenu", () => {
  it("offers owners view, edit and delete, and opens the delete dialog", async () => {
    openMenu(Role.OWNER);
    expect((await screen.findByRole("menuitem", { name: "View" })).getAttribute("href")).toBe("/orgs/o1");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toBeTruthy();
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(await screen.findByRole("dialog", { name: "Delete Acme?" })).toBeTruthy();
  });

  it("offers admins view and edit, and others only view", async () => {
    openMenu(Role.ADMIN);
    expect(await screen.findByRole("menuitem", { name: "Edit" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Delete" })).toBeNull();
    cleanup();
    openMenu(Role.DEVELOPER);
    expect(await screen.findByRole("menuitem", { name: "View" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Edit" })).toBeNull();
  });
});
