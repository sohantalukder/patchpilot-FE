import { describe, expect, it } from "vitest";

import { createCustomerApi } from "./customer";
import { stubFetch } from "./test-utils";

describe("dataClient", () => {
  it("resolves to the response's data", async () => {
    const { fetchImpl } = stubFetch(200, { data: { ready: true }, meta: { requestId: "r1" } });
    expect(await createCustomerApi("/api", fetchImpl).status.getStatus({})).toMatchObject({ ready: true });
  });

  it("rejects a response without data, which breaks the contract", async () => {
    const { fetchImpl } = stubFetch(200, { meta: { requestId: "r1" } });
    await expect(createCustomerApi("/api", fetchImpl).status.getStatus({})).rejects.toThrow("getStatus: response has no data");
  });
});
