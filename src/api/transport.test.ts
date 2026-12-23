import { describe, expect, it } from "vitest";
import { Code, ConnectError, createClient } from "@connectrpc/connect";
import { StatusService } from "@sohantalukder/patchpilot-rpc/common/v1";

import { createTransport } from "./transport";
import { stubFetch } from "./test-utils";

describe("createTransport", () => {
  it("speaks Connect JSON over POST to the same-origin proxy", async () => {
    const { fetchImpl, calls } = stubFetch(200, { ready: true });
    const client = createClient(StatusService, createTransport("/api", fetchImpl));

    const res = await client.getStatus({});

    expect(res.ready).toBe(true);
    expect(calls).toHaveLength(1);
    const [call] = calls;
    expect(call?.url).toBe("/api/patchpilot.common.v1.StatusService/GetStatus");
    expect(call?.init.method).toBe("POST");
    expect(call?.init.credentials).toBe("same-origin");
    const headers = new Headers(call?.init.headers);
    expect(headers.get("content-type")).toBe("application/json");
    expect(headers.get("connect-protocol-version")).toBe("1");
  });

  it("surfaces server errors as ConnectError with the server's code", async () => {
    const { fetchImpl } = stubFetch(503, { code: "unavailable", message: "try later" });
    const client = createClient(StatusService, createTransport("/api", fetchImpl));

    const err = await client.getStatus({}).catch((e: unknown) => ConnectError.from(e));

    expect(err).toBeInstanceOf(ConnectError);
    expect((err as ConnectError).code).toBe(Code.Unavailable);
  });
});
