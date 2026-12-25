import { expect, test } from "@playwright/test";

import { as } from "../lib/actors";
import { rpc } from "../lib/auth";
import { urls } from "../lib/env";
import { fixtures } from "../lib/fixtures";

/** Each staff page, what it says to someone without the role, and an RPC behind it. */
const pages = [
  { route: "/logs", refusal: "Security and operations staff only.", method: "admin.v1.Debug/SearchRequests", body: { pageSize: 10 } },
  { route: "/crashes", refusal: "Security and operations staff only.", method: "admin.v1.Debug/ListCrashGroups", body: { days: 7 } },
  { route: "/tickets", refusal: "Support staff only.", method: "admin.v1.Tickets/ListTickets", body: {} },
  { route: "/incidents", refusal: "Security, operations and staff admins only.", method: "admin.v1.Incidents/ListHolds", body: {} },
  { route: "/jobs", refusal: "Operations, security and staff admins only.", method: "admin.v1.Jobs/ListFailedJobs", body: {} },
  { route: "/audit", refusal: "Staff admins and security only.", method: "admin.v1.Audit/ListStaffAudit", body: { pageSize: 10 } },
  { route: "/support", refusal: "Support staff only.", method: "admin.v1.Support/ListMyGrants", body: {} },
];

test("staff without a role are refused on every staff page, in the console and by the API", async ({ browser }) => {
  const page = await as(browser, "norole");
  for (const p of pages) {
    await page.goto(`${urls.staff}${p.route}`);
    await expect(page.getByText(p.refusal), p.route).toBeVisible();
    const res = await rpc(page, p.method, p.body);
    expect(res.body.code, p.method).toBe("permission_denied");
  }
});

test("support staff can't read logs, crashes, the audit log or hold a deployment", async ({ browser }) => {
  const f = fixtures();
  const page = await as(browser, "support");
  for (const p of pages.filter((p) => ["/logs", "/crashes", "/audit", "/incidents"].includes(p.route))) {
    await page.goto(`${urls.staff}${p.route}`);
    await expect(page.getByText(p.refusal), p.route).toBeVisible();
    expect((await rpc(page, p.method, p.body)).body.code, p.method).toBe("permission_denied");
  }
  const hold = await rpc(page, "admin.v1.Incidents/HoldDeployment", { organizationId: f.gate.id, deploymentId: f.deploymentId, reason: "Support trying to hold it" });
  expect(hold.body.code).toBe("permission_denied");
  const view = await rpc(page, "admin.v1.Support/GetSupportView", { organizationId: f.gate.id });
  expect(view.body.code, "no grant, no access").toBe("not_found");
});

test("a customer session is not a staff session, and the staff console isn't reachable through the customer one", async ({ browser }) => {
  const owner = await as(browser, "owner");
  await owner.goto(`${urls.staff}/`);
  const me = await rpc(owner, "admin.v1.Session/GetMe", {});
  expect(me.status).toBe(401);
  const viaCustomer = await owner.request.post(`${urls.customer}/api/admin.v1.Session/GetMe`, {
    headers: { "Content-Type": "application/json", "Connect-Protocol-Version": "1", Origin: urls.customer },
    data: {},
  });
  expect(viaCustomer.status()).toBe(404);
});
