import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { MonitorForm } from "./monitor-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  push.mockReset();
  reply("GetMonitorTargets", ok({ members: [{ id: "u1", name: "Ana" }], slack: [{ id: "s1", name: "#mobile" }] }));
  reply("RunExplore", ok({ interval: "hour", groups: [], points: [] }));
});
afterEach(cleanup);

describe("MonitorForm", () => {
  it("creates an issue monitor and opens it", async () => {
    reply("CreateMonitor", ok({ monitor: { id: "m9" } }));
    renderWithClient(<MonitorForm orgId="o1" appId="a1" />);
    fireEvent.click(screen.getByRole("checkbox", { name: "An issue is seen many times" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Times" }), { target: { value: "50" } });
    fireEvent.click(await screen.findByRole("checkbox", { name: "Ana" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "#mobile" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: " Noisy issues " } });
    fireEvent.click(screen.getByRole("button", { name: "Create monitor" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/orgs/o1/apps/a1/stability/monitors/m9"));
    expect(bodies.CreateMonitor?.[0]).toEqual({
      organizationId: "o1",
      appId: "a1",
      fields: {
        name: "Noisy issues",
        kind: "issue",
        emailTo: ["u1"],
        slackIds: ["s1"],
        quietMinutes: 30,
        issue: { triggers: ["new", "frequency"], eventCount: 50, eventHours: 1 },
      },
    });
  });

  it("says what keeps it from saving, and shows the API's refusal", async () => {
    reply("CreateMonitor", refused("invalid_argument", "the warning level comes before the critical level"));
    renderWithClient(<MonitorForm orgId="o1" appId="a1" />);
    fireEvent.click(screen.getByRole("button", { name: "Create monitor" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Give the monitor a name.");
    fireEvent.click(screen.getByRole("radio", { name: "Number" }));
    expect(await screen.findByText("No sessions in the last 2 days yet.")).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Crash-free" } });
    fireEvent.change(screen.getByRole("textbox", { name: /^Warning/ }), { target: { value: "97" } });
    fireEvent.click(screen.getByRole("checkbox", { name: /Release guardrail/ }));
    fireEvent.click(screen.getByRole("button", { name: "Create monitor" }));
    expect(await screen.findByText("The warning level comes before the critical level")).toBeTruthy();
    expect(bodies.CreateMonitor?.[0]).toMatchObject({ fields: { kind: "metric", pauseDeployments: true, metric: { dataset: "sessions", measure: "crash_free", windowMinutes: 60, critical: 98, warning: 97, minRows: 1 } } });
  });

  it("keeps an existing monitor's kind and saves at the version read", async () => {
    reply("UpdateMonitor", ok({ monitor: { id: "m1" } }));
    const monitor = { id: "m1", version: 4, fields: { name: "New issues", kind: "issue", issue: { triggers: ["regressed"] }, quietMinutes: 60 } };
    renderWithClient(<MonitorForm orgId="o1" appId="a1" monitor={monitor as never} />);
    expect((screen.getByRole("radio", { name: "Number" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Save monitor" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/orgs/o1/apps/a1/stability/monitors/m1"));
    expect(bodies.UpdateMonitor?.[0]).toMatchObject({ id: "m1", version: 4, fields: { name: "New issues", quietMinutes: 60, issue: { triggers: ["regressed"] } } });
  });
});
