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

  it("routes session, organization and token calls to the customer services", async () => {
    const { fetchImpl, calls } = stubFetch(200, {});
    const api = createCustomerApi("/api", fetchImpl);
    await api.session.getMe({});
    await api.organizations.listOrganizations({});
    await api.apiTokens.listApiTokens({});
    await api.apps.listApps({});
    expect(calls.map((c) => c.url)).toEqual([
      "/api/patchpilot.customer.v1.SessionService/GetMe",
      "/api/patchpilot.customer.v1.OrganizationService/ListOrganizations",
      "/api/patchpilot.customer.v1.ApiTokenService/ListApiTokens",
      "/api/patchpilot.customer.v1.AppService/ListApps",
    ]);
  });
});
