import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { MonitorPage } from "./monitor-page";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  push.mockReset();
  reply("GetMonitorTargets", ok({ slack: [{ id: "s1", name: "#mobile" }] }));
  reply("RunExplore", ok({ interval: "hour", groups: [], points: [] }));
  reply("ListMonitorFirings", ok({ firings: [] }));
});
afterEach(cleanup);

const orgs = (role: string) => ok({ organizations: [{ id: "o1", name: "Org", myRole: role }] });
const monitor = {
  id: "m1",
  version: 3,
  level: "critical",
  levelTime: "2027-01-01T06:00:00Z",
  fields: {
    name: "Crash-free, production",
    kind: "metric",
    slackIds: ["s1"],
    pauseDeployments: true,
    quietMinutes: 30,
    metric: { dataset: "sessions", measure: "crash_free", query: "channel:production", windowMinutes: 60, critical: 98, warning: 99, minRows: 200 },
  },
};

describe("MonitorPage", () => {
  it("shows the status, the levels and who hears, and mutes at the version read", async () => {
    reply("ListOrganizations", orgs("ROLE_ADMIN"));
    reply("GetMonitor", ok({ monitor }));
    reply("UpdateMonitor", ok({ monitor: { ...monitor, version: 4 } }));
    renderWithClient(<MonitorPage orgId="o1" appId="a1" monitorId="m1" />);
    expect(await screen.findByRole("heading", { name: "Crash-free, production" })).toBeTruthy();
    expect(screen.getAllByText("Critical")).toHaveLength(2);
    expect(screen.getByText("below 98.0%")).toBeTruthy();
    expect(screen.getByText("below 99.0%")).toBeTruthy();
    expect(await screen.findByText("Slack #mobile, pauses deployments")).toBeTruthy();
    expect(await screen.findByText("Nothing has fired yet.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mute" }));
    await waitFor(() => expect(bodies.UpdateMonitor?.[0]).toMatchObject({ id: "m1", version: 3, fields: { muted: true, pauseDeployments: true } }));
  });

  it("offers viewers no edits", async () => {
    reply("ListOrganizations", orgs("ROLE_VIEWER"));
    reply("GetMonitor", ok({ monitor }));
    renderWithClient(<MonitorPage orgId="o1" appId="a1" monitorId="m1" />);
    expect(await screen.findByRole("heading", { name: "Crash-free, production" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Mute" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
  });
});
