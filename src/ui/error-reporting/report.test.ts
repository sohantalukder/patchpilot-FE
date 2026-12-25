import { afterEach, beforeEach, describe as group, expect, it, vi } from "vitest";

import { describe, reportBrowserError, reportServerError, resetForTest } from "./report";

const fetchMock = vi.fn(async () => new Response(null, { status: 202 }));

beforeEach(() => {
  resetForTest();
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  window.history.replaceState(null, "", "/orgs/o1/billing?token=abc");
});
afterEach(() => vi.unstubAllGlobals());

const sentBody = (i = 0) => JSON.parse((fetchMock.mock.calls[i] as unknown as [string, RequestInit])[1].body as string);

group("error reporting", () => {
  it("describes errors and anything else thrown", () => {
    expect(describe(new TypeError("x is undefined")).message).toBe("TypeError: x is undefined");
    expect(describe({ code: 1 }).message).toBe('Non-error thrown: {"code":1}');
  });

  it("sends the page path without its query, to the app's own endpoint", () => {
    reportBrowserError("customer", "/api/v1/client-errors", new Error("boom"), "req-1");
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("/api/v1/client-errors");
    expect(sentBody()).toMatchObject({ app: "customer", source: "browser", message: "Error: boom", url: "/orgs/o1/billing", requestId: "req-1" });
  });

  it("sends at most ten reports per page load", () => {
    for (let i = 0; i < 25; i++) reportBrowserError("web", "/api/client-errors", new Error(`e${i}`));
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });

  it("sends server errors straight to the API, and drops them without one", async () => {
    await reportServerError("admin", undefined, new Error("render"), "/finance?x=1");
    expect(fetchMock).not.toHaveBeenCalled();
    await reportServerError("admin", "http://127.0.0.1:8081", Object.assign(new Error("render"), { digest: "123" }), "/finance?x=1");
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("http://127.0.0.1:8081/v1/client-errors");
    expect(sentBody()).toMatchObject({ app: "admin", source: "next-server", message: "Error: render (digest 123)", url: "/finance" });
  });
});
