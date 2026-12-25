import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { as, type Actor } from "../lib/actors";
import { freshCustomer, rpcData } from "../lib/auth";
import { customers, stateDir, urls } from "../lib/env";
import { fixtures } from "../lib/fixtures";

// Screenshots of every P9 page in the light theme at 1440 and 390 px, for a person to look at (project "shots",
// not part of the gate run). Each page must not scroll sideways. Set SHOTS_DIR to keep them somewhere else.
const dir = process.env.SHOTS_DIR ?? path.join(stateDir, "shots");
const widths = [1440, 390];

test.use({ colorScheme: "light" });

async function shoot(page: Page, name: string) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(dir, `${name}-${width}.png`), fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect.soft(overflow, `${name} at ${width}px scrolls sideways by ${overflow}px`).toBeLessThanOrEqual(0);
  }
}

async function visit(browser: import("@playwright/test").Browser, who: Actor, pages: [string, string][]) {
  const page = await as(browser, who);
  for (const [name, url] of pages) {
    await page.goto(url);
    await shoot(page, name);
  }
  return page;
}

test("customer pages", async ({ browser }) => {
  const f = fixtures();
  const org = `${urls.customer}/orgs/${f.gate.id}`;
  const page = await visit(browser, "owner", [
    ["customer-settings", `${org}/settings`],
    ["customer-activity", `${org}/activity`],
    ["customer-support", `${org}/support`],
    ["customer-support-new", `${org}/support/new`],
    ["customer-keys", `${org}/apps/${f.app.id}/keys`],
    ["customer-deployment", `${org}/apps/${f.app.id}/deployments/${f.deploymentId}`],
  ]);
  const ticket = await rpcData(page, "customer.v1.Tickets/CreateTicket", { organizationId: f.gate.id, subject: "Screenshot ticket", body: "A ticket to photograph." });
  await page.goto(`${org}/support/${ticket.number}`);
  await shoot(page, "customer-ticket");
});

test("staff pages", async ({ browser }) => {
  const f = fixtures();
  const security = await visit(browser, "security", [
    ["staff-logs", `${urls.staff}/logs`],
    ["staff-crashes", `${urls.staff}/crashes`],
    ["staff-incidents", `${urls.staff}/incidents`],
    ["staff-jobs", `${urls.staff}/jobs`],
    ["staff-audit", `${urls.staff}/audit`],
  ]);
  await security.goto(`${urls.staff}/logs`);
  await security.locator("#requests a").first().click();
  await security.waitForURL(/\/logs\/\d+$/);
  await shoot(security, "staff-log-detail");

  const support = await visit(browser, "support", [
    ["staff-tickets", `${urls.staff}/tickets`],
    ["staff-support", `${urls.staff}/support`],
  ]);
  await support.goto(`${urls.staff}/tickets`);
  await support.locator("#inbox a").first().click();
  await support.waitForURL(/\/tickets\/[^/]+$/);
  await shoot(support, "staff-ticket");

  // The support view needs an active grant: ask for the other organization, let the owner allow it, look, then end it.
  const grant = await rpcData(support, "admin.v1.Support/RequestAccess", { organizationId: f.other.id, purpose: "Screenshots of the support view" }, urls.staff);
  const { page: owner, context } = await freshCustomer(browser, customers.owner);
  const ids = { organizationId: f.other.id, grantId: grant.grant.id };
  await rpcData(owner, "customer.v1.Support/ApproveGrant", { ...ids, hours: 1 });
  await support.goto(`${urls.staff}/support/${f.other.id}`);
  await expect(support.getByText(/Read-only support access until/)).toBeVisible();
  await shoot(support, "staff-support-view");
  await rpcData(owner, "customer.v1.Support/RevokeGrant", ids);
  await context.close();
});
