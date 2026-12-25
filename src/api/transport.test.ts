import { describe, expect, it } from "vitest";
import { Code, ConnectError, createClient } from "@connectrpc/connect";
import { Status } from "@sohantalukder/patchpilot-rpc/common/v1";

import { createTransport } from "./transport";
import { stubFetch } from "./test-utils";

describe("createTransport", () => {
  it("speaks Connect JSON over POST to the same-origin proxy", async () => {
    const { fetchImpl, calls } = stubFetch(200, { data: { ready: true }, meta: { requestId: "r1" } });
    const client = createClient(Status, createTransport("/api", fetchImpl));

    const res = await client.getStatus({});

    expect(res.data?.ready).toBe(true);
    expect(res.meta?.requestId).toBe("r1");
    expect(calls).toHaveLength(1);
    const [call] = calls;
    expect(call?.url).toBe("/api/common.v1.Status/GetStatus");
    expect(call?.init.method).toBe("POST");
    expect(call?.init.credentials).toBe("same-origin");
    const headers = new Headers(call?.init.headers);
    expect(headers.get("content-type")).toBe("application/json");
    expect(headers.get("connect-protocol-version")).toBe("1");
  });

  it("surfaces server errors as ConnectError with the server's code", async () => {
    const { fetchImpl } = stubFetch(503, { code: "unavailable", message: "try later" });
    const client = createClient(Status, createTransport("/api", fetchImpl));

    const err = await client.getStatus({}).catch((e: unknown) => ConnectError.from(e));

    expect(err).toBeInstanceOf(ConnectError);
    expect((err as ConnectError).code).toBe(Code.Unavailable);
  });
});

describe("lastRequestId", () => {
  it("remembers the latest answer's request ID", async () => {
    const { createTransport, lastRequestId } = await import("./transport");
    const { createClient } = await import("@connectrpc/connect");
    const { Status } = await import("@sohantalukder/patchpilot-rpc/common/v1");
    const fetchImpl = async () => new Response(JSON.stringify({ data: {}, meta: {} }), { status: 200, headers: { "Content-Type": "application/json", "X-Request-Id": "abc123" } });
    await createClient(Status, createTransport("/api", fetchImpl)).getStatus({});
    expect(lastRequestId()).toBe("abc123");
  });
});
