import { Code, ConnectError } from "@connectrpc/connect";
import { describe, expect, it } from "vitest";

import { isInvalidArgument, isUnauthenticated } from "./errors";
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

describe("isInvalidArgument", () => {
  it("is true for a 400 invalid_argument from the API", async () => {
    const { fetchImpl } = stubFetch(400, { code: "invalid_argument", message: "invalid argument: bad name" });
    const error = await createCustomerApi("/api", fetchImpl).organizations.createOrganization({ name: "" }).catch((e: unknown) => e);
    expect(isInvalidArgument(error)).toBe(true);
  });

  it("is false for other errors", () => {
    expect(isInvalidArgument(new ConnectError("internal error", Code.Internal))).toBe(false);
  });
});
