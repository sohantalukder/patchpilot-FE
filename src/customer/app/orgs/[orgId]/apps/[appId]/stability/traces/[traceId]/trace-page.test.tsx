import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ok, renderWithClient, reply, resetApi, unavailable } from "../../../../../../../test-utils";
import { TracePage } from "./trace-page";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const trace = "4bf92f3577b34da6a3ce929d0e0e4736";
const base = { appVersion: "0.1.0", appBuild: "1", platform: "android", device: { model: "Pixel 8", osVersion: "15" }, data: {} };
const data = {
  spans: [
    { ...base, spanId: "a", op: "ui.load", description: "CheckoutPage", time: "2027-01-01T06:00:00Z", durationMs: "640", status: "ok" },
    { ...base, spanId: "c", parentSpanId: "a", op: "http.client", description: "POST /v1/checkout", time: "2027-01-01T06:00:01.210Z", durationMs: "30000", status: "deadline_exceeded", data: { "http.method": "POST" } },
  ],
  errors: [{ id: "e1", type: "CheckoutTimeout", spanId: "c", issueNumber: 6, time: "2027-01-01T06:00:31.220Z" }],
  logs: [{ id: "l1", time: "2027-01-01T06:00:31Z", severity: "error", body: "checkout timed out", spanId: "c", traceId: trace, sessionId: "s", installation: "x", attributes: {}, device: {} }],
};

describe("TracePage", () => {
  it("shows the trace's facts and opens on the failed span with its errors and logs", async () => {
    reply("GetTrace", ok(data));
    renderWithClient(<TracePage orgId="o1" appId="a1" traceId={trace} />);
    expect(await screen.findByText(trace)).toBeTruthy();
    expect(screen.getByText("Pixel 8 · Android 15")).toBeTruthy();
    expect(screen.getByText("31.2 s")).toBeTruthy();
    const details = screen.getByRole("complementary", { name: "Span details" });
    expect(details.textContent).toContain("POST /v1/checkout");
    expect(details.textContent).toContain("+1.2 s");
    expect(details.textContent).toContain("http.method");
    expect(screen.getByRole("link", { name: /CheckoutTimeout #6/ }).getAttribute("href")).toBe("/orgs/o1/apps/a1/stability/issues/6");
    expect(screen.getByRole("button", { name: /checkout timed out/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /CheckoutPage/ }));
    expect(screen.getByRole("complementary", { name: "Span details" }).textContent).toContain("+0 ms");
    expect(screen.getAllByText("None.")).toHaveLength(2);
  });

  it("says when the trace is empty or failed to load", async () => {
    reply("GetTrace", ok({}));
    renderWithClient(<TracePage orgId="o1" appId="a1" traceId={trace} />);
    expect(await screen.findByText("Nothing in this trace.")).toBeTruthy();
    cleanup();
    reply("GetTrace", unavailable);
    renderWithClient(<TracePage orgId="o1" appId="a1" traceId={trace} />);
    expect(await screen.findByText("We couldn't load the trace.")).toBeTruthy();
  });
});
