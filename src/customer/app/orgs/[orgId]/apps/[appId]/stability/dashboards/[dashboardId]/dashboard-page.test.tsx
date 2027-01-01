import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, choose, ok, refused, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { DashboardPage, filterTerms, filtersFromUrl } from "./dashboard-page";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  push.mockReset();
  window.history.replaceState(null, "", "/orgs/o1/apps/a1/stability/dashboards/d1");
});
afterEach(cleanup);

const w = (id: string, title: string, extra: object = {}) => ({ id, title, kind: "number", width: 1, dataset: "errors", measure: "count", ...extra });
const dashboard = { id: "d1", name: "Health", days: 7, version: 3, widgets: [w("a", "Errors"), w("b", "Fatal", { query: "level:fatal" }), w("c", "By type", { kind: "line", width: 2, groupBy: "type" })], updatedBy: "Rafi" };

function setup(role = "ROLE_DEVELOPER") {
  reply("ListOrganizations", ok({ organizations: [{ id: "o1", name: "Org", myRole: role }] }));
  reply("GetDashboard", ok({ dashboard }));
  reply("RunExplore", ok({ interval: "day", groups: [{ group: "", value: 5, rows: "5" }] }));
  reply("SuggestIssueSearch", ok({ values: [{ value: "production", events: "9" }] }));
  renderWithClient(<DashboardPage orgId="o1" appId="a1" dashboardId="d1" />);
}

describe("DashboardPage", () => {
  it("runs every widget with the page's filters and keeps them in the URL", async () => {
    setup();
    expect(await screen.findByRole("heading", { name: "Health" })).toBeTruthy();
    expect(screen.getAllByRole("region").length).toBeGreaterThanOrEqual(3);
    await choose(screen.getByRole("combobox", { name: "Channel" }), "production");
    await choose(screen.getByRole("combobox", { name: "Platform" }), "Android");
    await waitFor(() => expect(bodies.RunExplore?.some((b) => (b as { spec: { query: string } }).spec.query === "level:fatal channel:production platform:android")).toBe(true));
    expect(window.location.search).toBe("?channel=production&platform=android");
    expect(screen.getByText(/Last saved by Rafi/)).toBeTruthy();
  });

  it("edits: renames, moves, resizes, removes and adds widgets, then saves at the version read", async () => {
    reply("UpdateDashboard", ok({ dashboard: { ...dashboard, version: 4 } }));
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Release health" } });
    fireEvent.click(screen.getByRole("button", { name: "Move Fatal earlier" }));
    await choose(screen.getByRole("combobox", { name: "Width of Errors" }), "Full");
    fireEvent.click(screen.getByRole("button", { name: "Remove By type" }));
    fireEvent.click(screen.getByRole("button", { name: "Add widget" }));
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Logs" } });
    await choose(screen.getByRole("combobox", { name: "Dataset" }), "Logs");
    fireEvent.click(screen.getAllByRole("button", { name: "Add widget" }).at(-1)!);
    fireEvent.click(screen.getByRole("button", { name: "Save dashboard" }));
    await waitFor(() => expect(bodies.UpdateDashboard?.[0]).toMatchObject({ id: "d1", version: 3, name: "Release health", days: 7 }));
    const saved = (bodies.UpdateDashboard?.[0] as { widgets: { id: string; width?: number; dataset: string }[] }).widgets;
    expect(saved.map((x) => x.id)).toEqual(["b", "a", "w3"]);
    expect(saved[1]!.width).toBe(4);
    expect(saved[2]!.dataset).toBe("logs");
  });

  it("says when someone else saved first", async () => {
    reply("UpdateDashboard", refused("aborted", "conflict: someone saved this dashboard"));
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    fireEvent.click(screen.getByRole("button", { name: "Save dashboard" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Someone saved this dashboard since you opened it");
  });

  it("duplicates and deletes, and shows viewers no editing", async () => {
    reply("CreateDashboard", ok({ dashboard: { id: "d9" } }));
    reply("DeleteDashboard", ok({ deleted: true }));
    setup();
    fireEvent.click(await screen.findByRole("button", { name: "Duplicate" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/orgs/o1/apps/a1/stability/dashboards/d9"));
    expect(bodies.CreateDashboard?.[0]).toMatchObject({ name: "Health copy", days: 7 });
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete this dashboard" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/orgs/o1/apps/a1/stability/dashboards"));
    cleanup();
    resetApi();
    setup("ROLE_VIEWER");
    expect(await screen.findByRole("heading", { name: "Health" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  });

  it("reads and writes filters", () => {
    expect(filtersFromUrl("?days=30&release=4.2.0&platform=web", 7)).toEqual({ days: 30, release: "4.2.0", channel: "", platform: "" });
    expect(filterTerms({ days: 7, release: "4.2 beta", channel: "prod", platform: "ios" })).toBe('release:"4.2 beta" channel:prod platform:ios');
  });
});
