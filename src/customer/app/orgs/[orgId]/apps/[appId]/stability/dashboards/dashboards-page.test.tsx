import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { DashboardsPage } from "./dashboards-page";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  push.mockReset();
});
afterEach(cleanup);

const orgs = (role: string) => ok({ organizations: [{ id: "o1", name: "Org", myRole: role }] });

describe("DashboardsPage", () => {
  it("lists the dashboards and makes one from a template", async () => {
    reply("ListOrganizations", orgs("ROLE_DEVELOPER"));
    reply("ListDashboards", ok({ dashboards: [{ id: "d1", name: "Errors overview", widgetCount: 7, updateTime: "2027-01-01T06:00:00Z", updatedBy: "Rafi" }] }));
    reply("CreateDashboard", ok({ dashboard: { id: "d2", name: "Mobile session health" } }));
    renderWithClient(<DashboardsPage orgId="o1" appId="a1" />);
    expect((await screen.findByRole("link", { name: "Errors overview" })).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/dashboards/d1");
    expect(screen.getByText(/7 widgets · saved/)).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: "New dashboard" }));
    fireEvent.click(await screen.findByRole("button", { name: /Mobile session health/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/orgs/o1/apps/a1/stability/dashboards/d2"));
    expect(bodies.CreateDashboard?.[0]).toEqual({ organizationId: "o1", appId: "a1", template: "session-health" });
  });

  it("offers no New dashboard to viewers, and says when there are none", async () => {
    reply("ListOrganizations", orgs("ROLE_VIEWER"));
    reply("ListDashboards", ok({ dashboards: [] }));
    renderWithClient(<DashboardsPage orgId="o1" appId="a1" />);
    expect(await screen.findByText("No dashboards yet.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "New dashboard" })).toBeNull();
  });
});
