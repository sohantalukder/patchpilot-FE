import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { durationText, spanTree, traceLengthMs, TraceWaterfall } from "./trace-waterfall";

afterEach(cleanup);

const ts = (ms: number) => ({ seconds: BigInt(Math.floor(ms / 1000)), nanos: (ms % 1000) * 1e6 });
const span = (spanId: string, parentSpanId: string, op: string, description: string, start: number, ms: number, status = "ok") =>
  ({ spanId, parentSpanId, op, description, time: ts(1_798_700_000_000 + start), durationMs: BigInt(ms), status, data: {}, device: {} }) as never;

const spans = [
  span("c", "b", "http.client", "POST /v1/checkout", 1210, 30000, "deadline_exceeded"),
  span("a", "", "ui.load", "CheckoutPage", 0, 640),
  span("b", "a", "ui.action", "tap Pay", 1200, 30010),
  span("d", "zz", "custom", "orphan", 100, 10),
];

describe("trace helpers", () => {
  it("orders spans as a tree and measures the trace", () => {
    expect(spanTree(spans).map(({ span: s, depth }) => [(s as { spanId: string }).spanId, depth])).toEqual([["a", 0], ["b", 1], ["c", 2], ["d", 0]]);
    expect(traceLengthMs(spans)).toBe(31210);
    expect(traceLengthMs([])).toBe(0);
    expect(durationText(143)).toBe("143 ms");
    expect(durationText(30010)).toBe("30.0 s");
  });
});

describe("TraceWaterfall", () => {
  it("draws each span with its status and the error, and picks a span", () => {
    const onSelect = vi.fn();
    render(<TraceWaterfall spans={spans} errors={[{ id: "e1", type: "CheckoutTimeout", spanId: "c", issueNumber: 6, message: "", time: ts(1_798_700_031_220) } as never]} selected="c" onSelect={onSelect} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getByText("deadline exceeded")).toBeTruthy();
    expect(screen.getByText(/CheckoutTimeout: the dashed line/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /POST \/v1\/checkout/ }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: /CheckoutPage/ }));
    expect(onSelect).toHaveBeenCalledWith("a");
  });
});
