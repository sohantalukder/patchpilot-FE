import { describe, expect, it } from "vitest";

import { createAdminApi } from "./index";
import { stubFetch } from "../test-utils";

describe("createAdminApi", () => {
  it("routes status calls through the given base URL", async () => {
    const { fetchImpl, calls } = stubFetch(200, { ready: true });
    const res = await createAdminApi("/staff-api", fetchImpl).status.getStatus({});
    expect(res.ready).toBe(true);
    expect(calls[0]?.url).toBe("/staff-api/patchpilot.common.v1.StatusService/GetStatus");
  });

  it("routes session and staff calls to the admin services, never the customer ones", async () => {
    const { fetchImpl, calls } = stubFetch(200, {});
    const api = createAdminApi("/api", fetchImpl);
    await api.session.getMe({});
    await api.staff.listStaff({});
    expect(calls.map((c) => c.url)).toEqual([
      "/api/patchpilot.admin.v1.SessionService/GetMe",
      "/api/patchpilot.admin.v1.StaffService/ListStaff",
    ]);
  });
});
