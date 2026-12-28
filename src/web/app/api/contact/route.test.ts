import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

const accepted = { data: { status: "check_email" }, meta: { requestId: "r1" } };
const fetchMock = vi.fn(async () => Response.json(accepted, { status: 202 }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  fetchMock.mockClear();
});

const form = JSON.stringify({ name: "Ada", email: "ada@example.com", topic: "sales", message: "Hi", website: "" });
const post = (body: string, headers: Record<string, string> = {}) => POST(new Request("http://site.test/api/contact", { method: "POST", body, headers }));

describe("POST /api/contact", () => {
  it("forwards the form with the browser's origin and address", async () => {
    vi.stubEnv("CUSTOMER_API_ORIGIN", "http://127.0.0.1:8080");
    vi.stubGlobal("fetch", fetchMock);
    const res = await post(form, { Origin: "https://www.example.com", "X-Forwarded-For": "203.0.113.9", Cookie: "secret=1" });
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual(accepted);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:8080/v1/contact");
    expect(init.body).toBe(form);
    expect(init.headers).toEqual({ "Content-Type": "application/json", Origin: "https://www.example.com", "X-Forwarded-For": "203.0.113.9" });
  });

  it("refuses oversize and invalid forms without calling the API", async () => {
    vi.stubEnv("CUSTOMER_API_ORIGIN", "http://127.0.0.1:8080");
    vi.stubGlobal("fetch", fetchMock);
    expect((await post("x".repeat(17 * 1024))).status).toBe(413);
    expect((await post("not json")).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("is off without an API", async () => {
    vi.stubGlobal("fetch", fetchMock);
    expect((await post(form)).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes the API's refusals through and says when it can't reach it", async () => {
    vi.stubEnv("CUSTOMER_API_ORIGIN", "http://127.0.0.1:8080");
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ code: "rate_limited" }, { status: 429, headers: { "Retry-After": "60" } })));
    const limited = await post(form);
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("60");
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
    expect((await post(form)).status).toBe(502);
  });
});
