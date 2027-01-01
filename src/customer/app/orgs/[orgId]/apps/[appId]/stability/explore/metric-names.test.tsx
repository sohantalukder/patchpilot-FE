import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi } from "../../../../../../test-utils";
import { MetricNames, withMetric } from "./metric-names";

vi.mock("../../../../../../api", async () => ({ api: (await import("../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("MetricNames", () => {
  it("swaps the query's metric and keeps its other terms", () => {
    expect(withMetric("", "cart.items")).toBe("name:cart.items");
    expect(withMetric("name:old plan:pro", "cart.items")).toBe("name:cart.items plan:pro");
  });

  it("lists the app's metrics and picks one", async () => {
    reply("ListMetricNames", ok({ metrics: [{ name: "checkout.total_ms", type: "distribution", unit: "ms" }, { name: "cart.items", type: "counter", unit: "" }] }));
    const pick = vi.fn();
    renderWithClient(<MetricNames orgId="o1" appId="a1" query="plan:pro" onPick={pick} />);
    fireEvent.click(await screen.findByRole("button", { name: /checkout\.total_ms/ }));
    expect(pick).toHaveBeenCalledWith("name:checkout.total_ms plan:pro");
    expect(screen.getByText("counter")).toBeTruthy();
  });

  it("says how to send metrics when there are none", async () => {
    reply("ListMetricNames", ok({ metrics: [] }));
    renderWithClient(<MetricNames orgId="o1" appId="a1" query="" onPick={() => undefined} />);
    expect(await screen.findByText(/No metrics yet/)).toBeTruthy();
  });
});
