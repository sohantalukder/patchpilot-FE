import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { MonitorsPage } from "./monitors-page";

let search = "";
vi.mock("next/navigation", () => ({ usePathname: () => "/orgs/o1/apps/a1/stability/monitors", useSearchParams: () => new URLSearchParams(search) }));
vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  search = "";
});
afterEach(cleanup);

const orgs = (role: string) => ok({ organizations: [{ id: "o1", name: "Org", myRole: role }] });
const crashFree = {
  id: "m1",
  level: "critical",
  lastFiredTime: "2027-01-01T06:00:00Z",
  fields: { name: "Crash-free, production", kind: "metric", slackIds: ["s1"], pauseDeployments: true, metric: { dataset: "sessions", measure: "crash_free", windowMinutes: 60, critical: 98 } },
};

describe("MonitorsPage", () => {
  it("lists monitors with their status in words, condition and targets", async () => {
    reply("ListOrganizations", orgs("ROLE_DEVELOPER"));
    reply("ListMonitors", ok({ monitors: [crashFree, { id: "m2", level: "ok", fields: { name: "New issues", kind: "issue", muted: true, issue: { triggers: ["new"] } } }] }));
    reply("GetMonitorTargets", ok({ slack: [{ id: "s1", name: "#mobile" }] }));
    renderWithClient(<MonitorsPage orgId="o1" appId="a1" />);
    expect((await screen.findByRole("link", { name: "Crash-free, production" })).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/monitors/m1");
    expect(screen.getByText("Critical")).toBeTruthy();
    expect(screen.getByText("Muted")).toBeTruthy();
    expect(screen.getByText("Crash-free sessions below 98.0% over 1 hour")).toBeTruthy();
    expect(await screen.findByText("Slack #mobile, pauses deployments")).toBeTruthy();
    expect(screen.getByText("Never")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Create monitor" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/monitors/new");
    expect(screen.getByRole("link", { name: "Rules" }).getAttribute("aria-current")).toBe("page");
  });

  it("offers viewers no Create monitor, and says when there are none", async () => {
    reply("ListOrganizations", orgs("ROLE_VIEWER"));
    reply("ListMonitors", ok({ monitors: [] }));
    reply("GetMonitorTargets", ok({}));
    renderWithClient(<MonitorsPage orgId="o1" appId="a1" />);
    expect(await screen.findByText("No monitors yet.")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Create monitor" })).toBeNull();
  });

  it("shows every monitor's firings on the History tab", async () => {
    search = "tab=history";
    reply("ListOrganizations", orgs("ROLE_VIEWER"));
    reply("ListMonitorFirings", ok({ firings: [
      { id: "f1", monitorId: "m2", monitorName: "New issues", monitorKind: "issue", level: "fired", reason: "regressed", issueNumber: 7, issueType: "StateError", sent: 2, paused: [], createTime: "2027-01-01T06:00:00Z" },
      { id: "f2", monitorId: "m1", monitorName: "Crash-free", monitorKind: "metric", level: "critical", reason: "threshold", value: 97.1, sent: 0, quiet: true, paused: [{ id: "d1", channel: "production", updateNumber: 12 }], createTime: "2027-01-01T05:00:00Z" },
    ] }));
    renderWithClient(<MonitorsPage orgId="o1" appId="a1" />);
    expect((await screen.findByRole("link", { name: "Regressed: #7 StateError" })).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/issues/7");
    expect(screen.getByText("Sent to 2")).toBeTruthy();
    expect(screen.getByText("Held by the quiet period, paused Update #12 on production")).toBeTruthy();
    expect(screen.getByRole("link", { name: "History" }).getAttribute("aria-current")).toBe("page");
  });
});
