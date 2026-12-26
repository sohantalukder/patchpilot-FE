import { generateKeyPairSync } from "node:crypto";

import { expect, test } from "@playwright/test";

import { as } from "../lib/actors";
import { rpcData } from "../lib/auth";
import { urls } from "../lib/env";
import { fixtures } from "../lib/fixtures";

// Store releases (ADR-0031): every app gets a Store page. With nothing recorded it shows the CLI commands per
// platform; an owner saves a Play key that is never shown again, only its hint, and sees the production approval rule.
// The app goes in the owner's second organization: the gate one already holds the Free plan's two apps.

/** A throwaway service account key in Play's JSON shape, with a fresh RSA key no store has ever seen. */
function fakePlayKey(email: string) {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
  const json = JSON.stringify({ type: "service_account", project_id: "patchpilot-e2e", client_email: email, private_key: privateKey, token_uri: "https://oauth2.googleapis.com/token" });
  return { json, keyBody: privateKey.split("\n")[2]! };
}

test("an owner opens the Store tab, gets the CLI steps and saves a Play key that only shows its hint", async ({ browser }) => {
  const f = fixtures();
  const owner = await as(browser, "owner");
  await owner.goto(urls.customer);
  const name = `Store ${f.stamp}`;
  const app = (
    await rpcData(owner, "customer.v1.Apps/CreateApp", {
      organizationId: f.other.id,
      name,
      slug: `store-${f.stamp}`,
      framework: "FRAMEWORK_FLUTTER",
      platforms: [
        { platform: "PLATFORM_ANDROID", storeId: `com.example.store${f.stamp}` },
        { platform: "PLATFORM_IOS", storeId: `com.example.store${f.stamp}` },
      ],
    })
  ).app;

  await owner.goto(`${urls.customer}/orgs/${f.other.id}/apps/${app.id}`);
  const tree = owner.locator('[data-sidebar="menu-item"]').filter({ has: owner.getByRole("button", { name }) });
  await tree.getByRole("link", { name: "Store", exact: true }).click();
  await expect(owner).toHaveURL(/\/apps\/[^/]+\/store$/);
  await expect(owner.getByRole("heading", { level: 1, name: "Store" })).toBeVisible();

  // CLI-only: both connections, the commands for each platform and the approval rule an owner can change.
  const play = owner.getByRole("article", { name: "Google Play connection" });
  await expect(play.getByText("Not connected")).toBeVisible();
  await expect(owner.getByRole("article", { name: "App Store Connect connection" })).toBeVisible();
  await expect(owner.getByText("No store releases yet.")).toBeVisible();
  await expect(owner.getByText(/patchpilot store upload --platform android --file app\.aab --track internal/)).toBeVisible();
  await owner.getByRole("tab", { name: "iOS" }).click();
  await expect(owner.getByText(/patchpilot store upload --platform ios --file app\.ipa --version 1\.2\.0 --build 45 --testflight-group/)).toBeVisible();
  await expect(owner.getByText(/exits with code 3/)).toBeVisible();
  await expect(owner.getByRole("switch", { name: "Require approval for production store actions" })).toHaveCount(2);
  await expect(play.getByRole("switch")).toHaveAttribute("aria-checked", "true");

  // Save a Play key. The worker checks it against Google; whatever it ends in, only the hint is ever on the page.
  const email = `e2e-${f.stamp}@patchpilot-e2e.iam.gserviceaccount.com`;
  const key = fakePlayKey(email);
  await play.getByRole("button", { name: "Connect" }).click();
  await play.getByLabel("Service account key (.json)").setInputFiles({ name: "service-account.json", mimeType: "application/json", buffer: Buffer.from(key.json) });
  await play.getByRole("button", { name: "Save key" }).click();
  await expect(play.getByText(email)).toBeVisible();
  await expect(play.getByText(/^(Checking|Failing|Connected)$/)).toBeVisible();
  await expect(play.getByRole("button", { name: "Replace key" })).toBeVisible();
  expect(await owner.content()).not.toContain(key.keyBody);

  await owner.reload();
  await expect(play.getByText(email)).toBeVisible();
  expect(await owner.content()).not.toContain(key.keyBody);
  expect(await owner.content()).not.toContain("BEGIN PRIVATE KEY");
});
