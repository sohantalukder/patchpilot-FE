import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, choose, ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { PerformancePage } from "./performance-page";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(() => {
  resetApi();
  window.history.replaceState(null, "", "/orgs/o1/apps/a1/stability/performance");
});
afterEach(cleanup);

describe("PerformancePage", () => {
  it("shows app starts by release, screens with their frames and HTTP calls", async () => {
    reply("GetVitals", ok({
      starts: [{ op: "app.start.cold", version: "", count: "10", p50Ms: 900, p75Ms: 1400, p95Ms: 6200 }, { op: "app.start.cold", version: "4.2.0", count: "6", p50Ms: 800, p75Ms: 1000, p95Ms: 1200 }],
      screens: [{ screen: "CheckoutPage", loads: "2", p50Ms: 700, p95Ms: 900, frames: "200", slowFrames: "6", frozenFrames: "3" }],
      calls: [{ host: "api.example.com", description: "GET /v1/price", calls: "5", failed: "1", p50Ms: 60, p95Ms: 80 }],
    }));
    renderWithClient(<PerformancePage orgId="o1" appId="a1" />);
    expect(await screen.findByText("Cold start")).toBeTruthy();
    expect(screen.getByText("6.2 s")).toBeTruthy();
    expect(screen.getByText("4.2.0")).toBeTruthy();
    expect(screen.getByText("3 frozen")).toBeTruthy();
    expect(screen.getByText("GET /v1/price")).toBeTruthy();
    expect(screen.getByText("20.0%")).toBeTruthy();
    expect(bodies.GetVitals?.[0]).toEqual({ organizationId: "o1", appId: "a1", days: 7 });
  });

  it("says how to turn tracing on when there are no traces, and filters into the URL", async () => {
    reply("GetVitals", ok({}));
    renderWithClient(<PerformancePage orgId="o1" appId="a1" />);
    expect(await screen.findByText("No traces in this period.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Issues page" }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability");
    await choose(screen.getByRole("combobox", { name: "Period" }), "Last 30 days");
    await waitFor(() => expect(window.location.search).toBe("?days=30"));
    expect(bodies.GetVitals?.at(-1)).toEqual({ organizationId: "o1", appId: "a1", days: 30 });
  });
});
