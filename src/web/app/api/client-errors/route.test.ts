import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

const fetchMock = vi.fn(async () => new Response(null, { status: 202 }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  fetchMock.mockClear();
});

const post = (body: string) => POST(new Request("http://site.test/api/client-errors", { method: "POST", body }));

describe("POST /api/client-errors", () => {
  it("forwards only the report's fields, as a web browser report", async () => {
    vi.stubEnv("CUSTOMER_API_ORIGIN", "http://127.0.0.1:8080");
    vi.stubGlobal("fetch", fetchMock);
    const res = await post(JSON.stringify({ app: "admin", source: "next-server", message: "boom", url: "/docs", cookie: "x" }));
    expect(res.status).toBe(202);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:8080/v1/client-errors");
    expect(JSON.parse(init.body as string)).toEqual({ app: "web", source: "browser", message: "boom", url: "/docs" });
  });

  it("drops reports without an API, and refuses oversize or invalid ones", async () => {
    vi.stubGlobal("fetch", fetchMock);
    expect((await post("{}")).status).toBe(204);
    vi.stubEnv("CUSTOMER_API_ORIGIN", "http://127.0.0.1:8080");
    expect((await post("x".repeat(33 * 1024))).status).toBe(413);
    expect((await post("not json")).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
