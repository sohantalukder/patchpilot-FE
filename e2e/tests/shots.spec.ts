import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { as, type Actor } from "../lib/actors";
import { freshCustomer, rpcData } from "../lib/auth";
import { customers, stateDir, urls } from "../lib/env";
import { fixtures } from "../lib/fixtures";
import { cliForApp } from "../lib/ship";

// Screenshots of every P9 page in the light theme at 1440 and 390 px, for a person to look at (project "shots",
// not part of the gate run). Each page must not scroll sideways. Set SHOTS_DIR to keep them somewhere else.
const dir = process.env.SHOTS_DIR ?? path.join(stateDir, "shots");
const widths = [1440, 390];

test.use({ colorScheme: process.env.SHOTS_SCHEME === "dark" ? "dark" : "light" });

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
    ["customer-home", org],
    ["customer-settings", `${org}/settings`],
    ["customer-settings-billing", `${org}/settings/billing`],
    ["customer-settings-account", `${org}/settings/account`],
    ["customer-settings-security", `${org}/settings/security`],
    ["customer-settings-webhooks", `${org}/settings/webhooks`],
    ["customer-settings-support-access", `${org}/settings/support-access`],
    ["customer-settings-export", `${org}/settings/export`],
    ["customer-activity", `${org}/activity`],
    ["customer-members", `${org}/settings/members`],
    ["customer-tokens", `${org}/tokens`],
    ["customer-deployments", `${org}/apps/${f.app.id}/deployments`],
    ["customer-support", `${org}/support`],
    ["customer-support-new", `${org}/support/new`],
    ["customer-keys", `${org}/apps/${f.app.id}/keys`],
    ["customer-deployment", `${org}/apps/${f.app.id}/deployments/${f.deploymentId}`],
  ]);
  const ticket = await rpcData(page, "customer.v1.Tickets/CreateTicket", { organizationId: f.gate.id, subject: "Screenshot ticket", body: "A ticket to photograph." });
  await page.goto(`${org}/support/${ticket.number}`);
  await shoot(page, "customer-ticket");
});

test("data pages", async ({ browser }) => {
  const f = fixtures();
  const app = `${urls.customer}/orgs/${f.gate.id}/apps/${f.app.id}`;
  // Setup makes a fresh app each run, so give it a schema, a signed revision with flags and a data deployment first.
  const owner = await as(browser, "owner");
  await owner.goto(urls.customer);
  const ids = { organizationId: f.gate.id, appId: f.app.id };
  const keys = [
    { key: "home.title", type: "string", default: "Welcome", maxLength: 80, description: "Headline on the home screen" },
    { key: "maxItems", type: "int", default: 20, min: 1, max: 100 },
    { key: "theme", type: "string", default: "light", enum: ["light", "dark", "system"] },
    { key: "checkout.enabled", type: "bool", default: false },
  ];
  await rpcData(owner, "customer.v1.Data/CreateSchema", { ...ids, schema: { name: "app-config", major: 1 }, keysJson: JSON.stringify(keys) });
  const flags = [
    {
      key: "checkout.v2",
      variants: { off: { type: "bool", value: false }, on: { type: "bool", value: true } },
      default: "off",
      seed: "shots-checkout-seed-01",
      rules: [
        { conditions: [{ field: "channel", op: "eq", value: "beta" }], variant: "on" },
        { conditions: [{ field: "attribute", name: "tier", op: "in", values: ["gold", "platinum"] }, { field: "appVersion", op: "gte", value: "2.4" }], split: [{ variant: "on", basisPoints: 2500 }, { variant: "off", basisPoints: 7500 }] },
      ],
    },
  ];
  const draft = await rpcData(owner, "customer.v1.Data/CreateRevisionDraft", { ...ids, platform: "PLATFORM_ANDROID", schema: { name: "app-config", major: 1 }, valuesJson: '{"maxItems":40,"theme":"dark"}', flagsJson: JSON.stringify(flags) });
  await rpcData(owner, "customer.v1.Data/CreateRevisionDraft", { ...ids, platform: "PLATFORM_ANDROID", schema: { name: "app-config", major: 1 }, valuesJson: '{"maxItems":60}', flagsJson: JSON.stringify(flags) });
  const token = await rpcData(owner, "customer.v1.ApiTokens/CreateApiToken", { organizationId: f.gate.id, name: `Shots ${f.stamp}`, scopes: ["apps:read", "data:read", "data:write", "deployments:write"], lifetimeDays: 1 });
  const cli = cliForApp(f.app.id, token.secret);
  cli("data", "sign", String(draft.revision.number), "--key", ".keys/content.pem");
  const deployment = /Deployment (\S+):/.exec(cli("deploy", "create", "--track", "data", "--revision", String(draft.revision.number), "--channel", "staging", "--max-percent", "50"))![1]!;
  cli("deploy", "step", deployment, "--percent", "25", "--key", ".keys/deployment.pem");

  const page = await visit(browser, "owner", [
    ["data-config", `${app}/data?tab=config`],
    ["data-flags", `${app}/data?tab=flags`],
    ["data-resources", `${app}/data?tab=resources`],
    ["data-revisions", `${app}/data?tab=revisions`],
    ["data-deployments", `${app}/deployments`],
  ]);
  await page.goto(`${app}/deployments/${deployment}`);
  await shoot(page, "data-deployment");
  await page.goto(`${app}/data?tab=config`);
  await page.getByRole("button", { name: "New schema" }).click();
  await shoot(page, "data-new-schema");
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
