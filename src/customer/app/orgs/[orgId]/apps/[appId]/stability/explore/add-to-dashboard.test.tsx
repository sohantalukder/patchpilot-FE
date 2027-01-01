import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { AddToDashboard, widgetFor } from "./add-to-dashboard";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const spec = { dataset: "spans", measure: "p95", groupBy: "description", query: "op:http.client", days: 7 };

describe("AddToDashboard", () => {
  it("turns a query into a widget", () => {
    expect(widgetFor(spec, ["w1"])).toEqual({ id: "w2", title: "Spans: p95 duration by description", kind: "line", width: 2, dataset: "spans", measure: "p95", groupBy: "description", query: "op:http.client" });
    expect(widgetFor({ ...spec, groupBy: "" }, []).kind).toBe("number");
  });

  it("appends the query to the chosen dashboard at the version it read", async () => {
    reply("ListDashboards", ok({ dashboards: [{ id: "d1", name: "Perf" }] }));
    reply("GetDashboard", ok({ dashboard: { id: "d1", name: "Perf", days: 14, version: 5, widgets: [{ id: "w1", title: "A", kind: "number", width: 1, dataset: "errors", measure: "count" }] } }));
    reply("UpdateDashboard", ok({ dashboard: { id: "d1", version: 6 } }));
    renderWithClient(<AddToDashboard orgId="o1" appId="a1" spec={spec} />);
    fireEvent.click(screen.getByRole("button", { name: "Add to dashboard" }));
    fireEvent.click(await screen.findByRole("button", { name: "Perf" }));
    expect(await screen.findByText(/Added to/)).toBeTruthy();
    await waitFor(() => expect(bodies.UpdateDashboard?.[0]).toMatchObject({ id: "d1", version: 5, name: "Perf", days: 14 }));
    expect((bodies.UpdateDashboard?.[0] as { widgets: unknown[] }).widgets).toHaveLength(2);
  });
});
