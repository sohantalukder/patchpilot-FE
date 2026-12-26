import { expect, test } from "@playwright/test";

import { as } from "../lib/actors";
import { urls } from "../lib/env";
import { fixtures } from "../lib/fixtures";

/**
 * The base64 runs that `text` always produces inside a longer base64 string, at each of the three byte alignments.
 * protobuf-es ships each .proto as a base64 descriptor, so service and package names only appear this way.
 */
function base64Forms(text: string): string[] {
  return [0, 1, 2].map((pad) => {
    const b64 = Buffer.from("\0".repeat(pad) + text).toString("base64");
    return b64.slice(Math.ceil((8 * pad) / 6), Math.floor((8 * (pad + text.length)) / 6));
  });
}

/** Anything that would mean staff code reached the customer's browser: admin RPC services, staff-only methods or modules. */
const staffMarkers = [
  "admin.v1",
  "/api/admin",
  "dist/gen/admin/",
  ...["ListStaffAudit", "HoldDeployment", "SearchRequests", "ListCrashGroups", "ListFailedJobs", "GrantStaffRole", "RequestTicketAccess", "GetSupportView"],
  ...base64Forms("admin.v1"),
  ...base64Forms("admin/v1/"),
];

test("the customer console's JavaScript has no admin clients or staff routes", async ({ browser }) => {
  const f = fixtures();
  const page = await as(browser, "owner");
  const scripts = new Set<string>();
  page.on("response", (r) => {
    if (r.request().resourceType() === "script" && new URL(r.url()).origin === urls.customer) scripts.add(r.url());
  });
  const org = `/orgs/${f.gate.id}`;
  for (const route of ["/", org, `${org}/settings`, `${org}/activity`, `${org}/settings/members`, `${org}/tokens`, `${org}/support`, `${org}/support/new`, `${org}/settings/billing`, `${org}/apps/${f.app.id}`, `${org}/apps/${f.app.id}/keys`, `${org}/apps/${f.app.id}/deployments/${f.deploymentId}`]) {
    await page.goto(`${urls.customer}${route}`);
    await page.waitForLoadState("networkidle");
  }
  for (const route of ["/logs", "/audit", "/staff", "/tickets", "/incidents"]) {
    const res = await page.request.get(`${urls.customer}${route}`);
    expect(res.status(), `customer console serves ${route}`).toBe(404);
  }

  expect(scripts.size).toBeGreaterThan(5);
  let customerClients = 0;
  for (const url of scripts) {
    const body = await (await page.request.get(url)).text();
    if (base64Forms("customer.v1").some((m) => body.includes(m))) customerClients++;
    for (const marker of staffMarkers) expect(body.includes(marker), `${url} contains ${marker}`).toBe(false);
  }
  expect(customerClients, "the scan found the customer RPC descriptors, so the check can see a descriptor").toBeGreaterThan(0);
});
