import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { App } from "@patchpilot/api/customer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithClient, resetApi } from "../../test-utils";
import { AppActionsMenu } from "./app-actions-menu";

vi.mock("../../api", async () => ({ api: (await import("../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const app = { id: "a1", name: "Shop", slug: "shop", platforms: [] } as unknown as App;

function openMenu(canEdit: boolean, canDelete: boolean) {
  renderWithClient(<AppActionsMenu orgId="o1" app={app} canEdit={canEdit} canDelete={canDelete} />);
  fireEvent.pointerDown(screen.getByRole("button", { name: "Actions for Shop" }), { button: 0, ctrlKey: false, pointerType: "mouse" });
}

describe("AppActionsMenu", () => {
  it("offers owners view, edit and delete, and opens the delete dialog", async () => {
    openMenu(true, true);
    expect((await screen.findByRole("menuitem", { name: "View" })).getAttribute("href")).toBe("/orgs/o1/apps/a1");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toBeTruthy();
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(await screen.findByRole("dialog", { name: "Delete Shop?" })).toBeTruthy();
  });

  it("offers only view to members who can't manage apps", async () => {
    openMenu(false, false);
    expect(await screen.findByRole("menuitem", { name: "View" })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: "Edit" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Delete" })).toBeNull();
  });
});
