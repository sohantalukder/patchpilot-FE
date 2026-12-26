import { generateKeyPairSync } from "node:crypto";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { as } from "../lib/actors";
import { rpcData } from "../lib/auth";
import { stateDir, urls } from "../lib/env";
import { fixtures } from "../lib/fixtures";

// Screenshots of the Store page (project "shots", not part of the gate run): empty, then with saved keys, reported
// releases and an approval request. Same rules as shots.spec.ts: light theme, 1440 and 390 px, no sideways scroll.
const dir = process.env.SHOTS_DIR ?? path.join(stateDir, "shots");

test.use({ colorScheme: "light" });

async function shoot(page: Page, name: string) {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(dir, `${name}-${width}.png`), fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect.soft(overflow, `${name} at ${width}px scrolls sideways by ${overflow}px`).toBeLessThanOrEqual(0);
  }
}

const pem = (type: "rsa" | "ec") =>
  type === "rsa"
    ? generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } }).privateKey
    : generateKeyPairSync("ec", { namedCurve: "prime256v1", privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } }).privateKey;
const b64 = (s: string) => Buffer.from(s).toString("base64");

test("store page", async ({ browser }) => {
  const f = fixtures();
  const owner = await as(browser, "owner");
  await owner.goto(urls.customer);
  const ids = { organizationId: f.other.id };
  const app = (
    await rpcData(owner, "customer.v1.Apps/CreateApp", {
      ...ids,
      name: `Storefront ${f.stamp}`,
      slug: `storefront-${f.stamp}`,
      platforms: [
        { platform: "PLATFORM_ANDROID", storeId: `com.example.storefront${f.stamp}` },
        { platform: "PLATFORM_IOS", storeId: `com.example.storefront${f.stamp}` },
      ],
    })
  ).app;
  const store = `${urls.customer}/orgs/${f.other.id}/apps/${app.id}/store`;
  await owner.goto(store);
  await expect(owner.getByText("No store releases yet.")).toBeVisible();
  await shoot(owner, "customer-store-empty");

  // Saved keys (the worker can't reach the stores locally, so they end up checking or failing), reported releases
  // and a production request from the CLI's token.
  const appIds = { ...ids, appId: app.id };
  await rpcData(owner, "customer.v1.Store/ConnectStore", {
    ...appIds,
    platform: "PLATFORM_ANDROID",
    play: { serviceAccountJson: b64(JSON.stringify({ type: "service_account", client_email: `release-ci@storefront-${f.stamp}.iam.gserviceaccount.com`, private_key: pem("rsa"), token_uri: "https://oauth2.googleapis.com/token" })) },
  });
  await rpcData(owner, "customer.v1.Store/ConnectStore", {
    ...appIds,
    platform: "PLATFORM_IOS",
    appStore: { issuerId: "69a6de70-1d2c-47e3-e053-5b8c7c11a4d1", keyId: "2X9R4HXF34", p8: b64(pem("ec")) },
  });
  const token = await rpcData(owner, "customer.v1.ApiTokens/CreateApiToken", { ...ids, name: `Store shots ${f.stamp}`, scopes: ["apps:read", "store:read", "store:write"], lifetimeDays: 1 });
  const rest = async (p: string, body: unknown) => {
    const res = await fetch(`${urls.customerApi}/v1/apps/${app.id}/store/${p}`, { method: "POST", headers: { Authorization: `Bearer ${token.secret}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    expect(res.ok, `${p}: ${res.status} ${await res.text()}`).toBe(true);
  };
  await rest("releases", { event: "promote", platform: "android", version: "1.1.0", build: "40", track: "production", status: "completed" });
  await rest("releases", { event: "promote", platform: "android", version: "1.2.0", build: "45", track: "production", status: "in_progress", rolloutFraction: 0.2, inAppUpdatePriority: 3 });
  await rest("releases", { event: "upload", platform: "android", version: "1.3.0", build: "46", track: "internal", status: "completed" });
  await rest("releases", { event: "submit", platform: "ios", version: "1.2.0", build: "45", track: "app_store", status: "approved", phasedState: "active", phasedDay: 3, reviewState: "READY_FOR_SALE" });
  await rest("releases", { event: "upload", platform: "ios", version: "1.3.0", build: "46", track: "testflight", status: "ready" });
  await rest("actions/check", { platform: "android", op: "rollout", track: "production", versionCodes: [45], userFraction: 0.5, appVersion: "1.2.0" });

  await owner.goto(store);
  await expect(owner.getByText("Rolling out")).toBeVisible();
  await expect(owner.getByText(/Roll out build 45 \(1\.2\.0\) on Production to 50%/)).toBeVisible();
  await shoot(owner, "customer-store");

  await owner.getByRole("button", { name: "Promote to production" }).click();
  await expect(owner.getByRole("dialog")).toBeVisible();
  await shoot(owner, "customer-store-promote");
  await owner.keyboard.press("Escape");

  await owner.goto(`${urls.customer}/orgs/${f.other.id}/apps/${app.id}`);
  await expect(owner.getByRole("heading", { name: "In the stores" })).toBeVisible();
  await shoot(owner, "customer-store-overview");
});
