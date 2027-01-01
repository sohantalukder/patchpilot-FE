import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bodies, calls, ok, renderWithClient, reply, resetApi } from "../../../../../../../test-utils";
import { EventTrace } from "./event-trace";

vi.mock("../../../../../../../api", async () => ({ api: (await import("../../../../../../../test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

const trace = "4bf92f3577b34da6a3ce929d0e0e4736";
const span = (spanId: string, parentSpanId: string, op: string, description: string, time: string, durationMs: string, status = "ok") => ({ spanId, parentSpanId, op, description, time, durationMs, status });

describe("EventTrace", () => {
  it("draws the event's trace and links to the trace page", async () => {
    reply("GetTrace", ok({ spans: [span("a", "", "ui.load", "CheckoutPage", "2027-01-01T06:00:00Z", "640"), span("c", "a", "http.client", "POST /v1/checkout", "2027-01-01T06:00:01.210Z", "30000", "deadline_exceeded")], errors: [{ id: "e1", type: "CheckoutTimeout", spanId: "c", issueNumber: 6, time: "2027-01-01T06:00:31.220Z" }] }));
    renderWithClient(<EventTrace orgId="o1" appId="a1" traceId={trace} />);
    expect(await screen.findByText("POST /v1/checkout")).toBeTruthy();
    expect(bodies.GetTrace?.[0]).toEqual({ organizationId: "o1", appId: "a1", traceId: trace });
    expect(screen.getByText(/2 spans · 31\.2 s · 1 error/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "View full trace" }).getAttribute("href")).toBe(`/orgs/o1/apps/a1/stability/traces/${trace}`);
  });

  it("says when the event has no trace, or its trace wasn't sampled", async () => {
    renderWithClient(<EventTrace orgId="o1" appId="a1" traceId="" />);
    expect(screen.getByText(/No trace for this event/)).toBeTruthy();
    expect(calls).not.toContain("GetTrace");
    cleanup();
    reply("GetTrace", ok({ spans: [], errors: [{ id: "e1", type: "X", spanId: "c", issueNumber: 6 }] }));
    renderWithClient(<EventTrace orgId="o1" appId="a1" traceId={trace} />);
    expect(await screen.findByText(/wasn't sampled/)).toBeTruthy();
  });
});
