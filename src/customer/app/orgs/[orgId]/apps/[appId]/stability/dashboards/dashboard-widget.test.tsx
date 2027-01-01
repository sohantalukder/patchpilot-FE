import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, refused, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { DashboardWidgetCard, widgetSpec } from "./dashboard-widget";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const widget = (extra: object) => ({ id: "w1", title: "Errors", kind: "number", width: 1, dataset: "errors", measure: "count", groupBy: "type", query: "level:fatal", ...extra });

describe("widgetSpec", () => {
  it("adds the page's filter, never groups a number, and caps sessions at 8 days", () => {
    expect(widgetSpec(widget({}), 30, "release:4.2.0")).toEqual({ dataset: "errors", measure: "count", groupBy: "", query: "level:fatal release:4.2.0", days: 30 });
    expect(widgetSpec(widget({ kind: "bar", dataset: "sessions", measure: "crash_free", groupBy: "release", query: "" }), 30, "")).toEqual({ dataset: "sessions", measure: "crash_free", groupBy: "release", query: "", days: 8 });
  });
});

describe("DashboardWidgetCard", () => {
  it("draws a number with its rows", async () => {
    reply("RunExplore", ok({ interval: "day", groups: [{ group: "", value: 98.56, rows: "12480" }] }));
    renderWithClient(<DashboardWidgetCard orgId="o1" appId="a1" widget={widget({ title: "Crash-free", dataset: "sessions", measure: "crash_free", groupBy: "", query: "" })} days={7} filter="channel:production" />);
    expect(await screen.findByText("98.6%")).toBeTruthy();
    expect(screen.getByText("crash-free sessions · 12,480 sessions")).toBeTruthy();
    expect(bodies.RunExplore?.[0]).toMatchObject({ spec: { dataset: "sessions", query: "channel:production", days: 7 } });
  });

  it("draws bars and tables with formatted values, and says when empty or failed", async () => {
    reply("RunExplore", ok({ interval: "day", groups: [{ group: "CartPage", value: 1400, rows: "3" }, { group: "", value: 200, rows: "1" }] }));
    renderWithClient(<DashboardWidgetCard orgId="o1" appId="a1" widget={widget({ title: "Slowest", kind: "bar", dataset: "spans", measure: "p95", groupBy: "description", query: "" })} days={7} filter="" />);
    expect(await screen.findByText("1.4 s")).toBeTruthy();
    expect(screen.getByText("(none)")).toBeTruthy();
    cleanup();
    resetApi();
    reply("RunExplore", ok({ interval: "day", groups: [{ group: "Pixel 8", value: 4, rows: "4" }] }));
    renderWithClient(<DashboardWidgetCard orgId="o1" appId="a1" widget={widget({ title: "By device", kind: "table", groupBy: "device" })} days={7} filter="" />);
    expect(await screen.findByText("Pixel 8")).toBeTruthy();
    cleanup();
    resetApi();
    reply("RunExplore", ok({ interval: "day", groups: [] }));
    renderWithClient(<DashboardWidgetCard orgId="o1" appId="a1" widget={widget({})} days={7} filter="" />);
    expect(await screen.findByText("No errors in this period.")).toBeTruthy();
    cleanup();
    resetApi();
    reply("RunExplore", refused("invalid_argument", "invalid argument: this query took too long; narrow the period or add filters"));
    renderWithClient(<DashboardWidgetCard orgId="o1" appId="a1" widget={widget({})} days={90} filter="" />);
    expect((await screen.findByRole("alert")).textContent).toContain("took too long");
  });
});
