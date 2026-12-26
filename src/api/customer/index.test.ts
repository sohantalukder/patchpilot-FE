import { describe, expect, it } from "vitest";

import { createCustomerApi } from "./index";
import { stubFetch } from "../test-utils";

describe("createCustomerApi", () => {
  it("routes status calls through the given base URL", async () => {
    const { fetchImpl, calls } = stubFetch(200, { data: { ready: false }, meta: { requestId: "r1" } });
    const res = await createCustomerApi("/api", fetchImpl).status.getStatus({});
    expect(res.ready).toBe(false);
    expect(calls[0]?.url).toBe("/api/common.v1.Status/GetStatus");
  });

  it("routes session, organization and token calls to the customer services", async () => {
    const { fetchImpl, calls } = stubFetch(200, { data: {}, meta: { requestId: "r1" } });
    const api = createCustomerApi("/api", fetchImpl);
    await api.session.getMe({});
    await api.organizations.listOrganizations({});
    await api.apiTokens.listApiTokens({});
    await api.apps.listApps({});
    await api.analytics.getAppUsage({});
    await api.billing.getBilling({});
    await api.support.listGrants({});
    await api.tickets.listTickets({});
    await api.apps.listRoots({});
    await api.exports.exportOrganization({});
    await api.webhooks.listWebhooks({});
    await api.data.listSchemas({});
    await api.store.listStoreReleases({});
    expect(calls.map((c) => c.url)).toEqual([
      "/api/customer.v1.Session/GetMe",
      "/api/customer.v1.Organizations/ListOrganizations",
      "/api/customer.v1.ApiTokens/ListApiTokens",
      "/api/customer.v1.Apps/ListApps",
      "/api/customer.v1.Analytics/GetAppUsage",
      "/api/customer.v1.Billing/GetBilling",
      "/api/customer.v1.Support/ListGrants",
      "/api/customer.v1.Tickets/ListTickets",
      "/api/customer.v1.Apps/ListRoots",
      "/api/customer.v1.Exports/ExportOrganization",
      "/api/customer.v1.Webhooks/ListWebhooks",
      "/api/customer.v1.Data/ListSchemas",
      "/api/customer.v1.Store/ListStoreReleases",
    ]);
  });
});
