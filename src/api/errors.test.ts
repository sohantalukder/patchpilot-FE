import { Code, ConnectError } from "@connectrpc/connect";
import { describe, expect, it } from "vitest";

import { apiMessage, isUnauthenticated, problemOf, rpcCode } from "./errors";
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

describe("problemOf", () => {
  it("reads the problem detail the API attaches to an error", async () => {
    const { createCustomerApi } = await import("./customer");
    const { stubFetch } = await import("./test-utils");
    const { ProblemSchema } = await import("@sohantalukder/patchpilot-rpc/common/v1/meta");
    const { create, toBinary } = await import("@bufbuild/protobuf");
    const problem = create(ProblemSchema, { type: "about:blank", title: "Not Found", status: 404, code: "not_found", detail: "app not found", requestId: "req-9" });
    const value = btoa(String.fromCharCode(...toBinary(ProblemSchema, problem))).replace(/=+$/, "");
    const { fetchImpl } = stubFetch(404, { code: "not_found", message: "app not found", details: [{ type: "common.v1.Problem", value }] });
    const err = await createCustomerApi("/api", fetchImpl).apps.getApp({}).catch((e: unknown) => e);
    expect(problemOf(err)).toMatchObject({ status: 404, code: "not_found", requestId: "req-9" });
  });

  it("is undefined for failures that never reached the API", () => {
    expect(problemOf(new Error("offline"))).toBeUndefined();
  });
});

describe("apiMessage", () => {
  async function refused(code: string, detail: string) {
    const { ProblemSchema } = await import("@sohantalukder/patchpilot-rpc/common/v1/meta");
    const { create, toBinary } = await import("@bufbuild/protobuf");
    const problem = create(ProblemSchema, { type: "about:blank", title: "x", status: 409, code, detail, requestId: "r" });
    const value = btoa(String.fromCharCode(...toBinary(ProblemSchema, problem))).replace(/=+$/, "");
    const { fetchImpl } = stubFetch(409, { code, message: detail, details: [{ type: "common.v1.Problem", value }] });
    return createCustomerApi("/api", fetchImpl).apps.getApp({}).catch((e: unknown) => e);
  }

  it("shows the API's sentence without its error-kind prefix", async () => {
    expect(apiMessage(await refused("aborted", "quota exceeded: the Free plan includes 2 apps"))).toBe("The Free plan includes 2 apps");
  });

  it("never shows internal errors or text that didn't come in a problem", async () => {
    expect(apiMessage(await refused("internal", "internal error"))).toBeUndefined();
    expect(apiMessage(new ConnectError("dial tcp 10.0.0.5", Code.Aborted))).toBeUndefined();
  });
});
