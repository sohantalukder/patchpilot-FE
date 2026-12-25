import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LogDetail } from "./log-detail";
import { ok, renderWithClient, reply, resetApi } from "./test-utils";

vi.mock("./api", async () => ({ api: (await import("./test-utils")).testApi }));

beforeEach(resetApi);
afterEach(cleanup);

describe("LogDetail", () => {
  it("shows the request's bodies, log lines and crash", async () => {
    reply("GetRequest", ok({
      request: { id: "7", service: "customer-api", requestId: "abc", method: "POST", path: "/customer.v1.Apps/ListApps", status: 500, durationMs: 9 },
      requestHeaders: '{"Content-Type":"application/json"}', requestBody: '{"organizationId":"o1"}', responseBody: '{"code":"internal"}',
      logs: [{ level: "ERROR", message: "rpc failed", attrs: '{"error":"boom"}' }],
      crashes: [{ id: "3", source: "server", service: "customer-api", message: "boom", stack: "goroutine 1 [running]" }],
    }));
    renderWithClient(<LogDetail id="7" />);
    expect(await screen.findByText(/"organizationId": "o1"/)).toBeTruthy();
    expect(screen.getByText("rpc failed")).toBeTruthy();
    expect(screen.getByText("goroutine 1 [running]")).toBeTruthy();
  });

  it("says when a request is gone", async () => {
    reply("GetRequest", { status: 404, body: { code: "not_found", message: "x" } });
    renderWithClient(<LogDetail id="9" />);
    expect(await screen.findByText(/isn't in the logs/)).toBeTruthy();
  });
});
