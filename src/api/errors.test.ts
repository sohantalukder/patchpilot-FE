import { Code, ConnectError } from "@connectrpc/connect";
import { describe, expect, it } from "vitest";

import { isUnauthenticated, rpcCode } from "./errors";
import { createCustomerApi } from "./customer";
import { stubFetch } from "./test-utils";

describe("isUnauthenticated", () => {
  it("is true for a 401 from the API", async () => {
    const { fetchImpl } = stubFetch(401, { code: "unauthenticated", message: "sign-in required" });
    const error = await createCustomerApi("/api", fetchImpl).session.getMe({}).catch((e: unknown) => e);
    expect(isUnauthenticated(error)).toBe(true);
  });

  it("is false for outages and other codes", () => {
    expect(isUnauthenticated(new ConnectError("down", Code.Unavailable))).toBe(false);
    expect(isUnauthenticated(new ConnectError("no", Code.PermissionDenied))).toBe(false);
    expect(isUnauthenticated(new TypeError("Failed to fetch"))).toBe(false);
  });
});

describe("rpcCode", () => {
  it("reads the code of a real API reply", async () => {
    const { fetchImpl } = stubFetch(400, { code: "failed_precondition", message: "x" });
    const error = await createCustomerApi("/api", fetchImpl).organizations.acceptInvitation({ token: "t" }).catch((e: unknown) => e);
    expect(rpcCode(error)).toBe("failed_precondition");
  });

  it("maps the codes screens act on", () => {
    expect(rpcCode(new ConnectError("", Code.PermissionDenied))).toBe("permission_denied");
    expect(rpcCode(new ConnectError("", Code.Aborted))).toBe("aborted");
    expect(rpcCode(new ConnectError("", Code.NotFound))).toBe("not_found");
    expect(rpcCode(new ConnectError("", Code.InvalidArgument))).toBe("invalid_argument");
    expect(rpcCode(new ConnectError("", Code.AlreadyExists))).toBe("already_exists");
    expect(rpcCode(new ConnectError("", Code.ResourceExhausted))).toBe("resource_exhausted");
  });

  it("calls everything else other", () => {
    expect(rpcCode(new ConnectError("internal error", Code.Internal))).toBe("other");
    expect(rpcCode(new TypeError("Failed to fetch"))).toBe("other");
    expect(rpcCode(undefined)).toBe("other");
  });
});
