import { describe, expect, it } from "vitest";

import { createAdminApi } from "./index";
import { stubFetch } from "../test-utils";

describe("createAdminApi", () => {
  it("routes status calls through the given base URL", async () => {
    const { fetchImpl, calls } = stubFetch(200, { data: { ready: true }, meta: { requestId: "r1" } });
    const res = await createAdminApi("/staff-api", fetchImpl).status.getStatus({});
    expect(res.ready).toBe(true);
    expect(calls[0]?.url).toBe("/staff-api/common.v1.Status/GetStatus");
  });

  it("routes session and staff calls to the admin services, never the customer ones", async () => {
    const { fetchImpl, calls } = stubFetch(200, { data: {}, meta: { requestId: "r1" } });
    const api = createAdminApi("/api", fetchImpl);
    await api.session.getMe({});
    await api.staff.listStaff({});
    await api.operations.getPlatformUsage({});
    await api.finance.getFinanceOverview({});
    await api.support.listMyGrants({});
    await api.incidents.listHolds({});
    await api.audit.listStaffAudit({});
    await api.jobs.listFailedJobs({});
    await api.debug.listCrashGroups({});
    await api.tickets.listTickets({});
    expect(calls.map((c) => c.url)).toEqual([
      "/api/admin.v1.Session/GetMe",
      "/api/admin.v1.Staff/ListStaff",
      "/api/admin.v1.Operations/GetPlatformUsage",
      "/api/admin.v1.Finance/GetFinanceOverview",
      "/api/admin.v1.Support/ListMyGrants",
      "/api/admin.v1.Incidents/ListHolds",
      "/api/admin.v1.Audit/ListStaffAudit",
      "/api/admin.v1.Jobs/ListFailedJobs",
      "/api/admin.v1.Debug/ListCrashGroups",
      "/api/admin.v1.Tickets/ListTickets",
    ]);
  });
});
