import { describe, expect, it } from "vitest";

import { createCustomerApi } from "./index";
import { stubFetch } from "../test-utils";

describe("createCustomerApi", () => {
  it("routes status calls through the given base URL", async () => {
    const { fetchImpl, calls } = stubFetch(200, { ready: false });
    const res = await createCustomerApi("/api", fetchImpl).status.getStatus({});
    expect(res.ready).toBe(false);
    expect(calls[0]?.url).toBe("/api/patchpilot.common.v1.StatusService/GetStatus");
  });
});
