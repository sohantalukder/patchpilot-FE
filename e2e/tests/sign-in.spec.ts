import { expect, test } from "@playwright/test";

import { emailCode, totp } from "../lib/auth";
import { customers, staff, urls } from "../lib/env";

// Sign-in from each console's own button, in a clean browser: the flows the second users rely on. Runs in Chromium and
// WebKit (Safari's engine refuses Secure cookies over plain http, which broke local sign-in once).

test("the second customer signs in from the customer console, finishing with the emailed code", async ({ page }) => {
  const since = Date.now() - 2000;
  await page.goto(`${urls.customer}/`);
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await page.locator("#username").fill(customers.member.username);
  await page.locator("#password").fill(customers.member.password);
  await page.locator("#kc-login").click();
  await page.waitForURL((u) => u.origin === urls.customer && u.pathname === "/sign-in/verify");
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.getByLabel("Sign-in code").fill(await emailCode(page, customers.member, since));
  await page.waitForURL((u) => u.origin === urls.customer && u.pathname !== "/sign-in/verify");
  await expect(page.getByText(`${customers.member.firstName} ${customers.member.lastName}`).first()).toBeVisible();
});

test("staff sign in with password and one-time code, and a role-less account sees nothing to do", async ({ page }) => {
  await page.goto(`${urls.staff}/`);
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await page.locator("#username").fill(staff.norole.username);
  await page.locator("#password").fill(staff.norole.password);
  await page.locator("#kc-login").click();
  await page.locator("#otp").waitFor();
  // Codes are single use per 30 s step; another project may have just spent this one.
  await expect(async () => {
    if (30 - (Math.floor(Date.now() / 1000) % 30) < 5) await page.waitForTimeout(6000);
    if (!(await page.locator("#otp").isVisible())) return;
    await page.locator("#otp").fill(totp());
    await page.locator("#kc-login").click();
    await page.waitForURL((u) => u.origin === urls.staff, { timeout: 5000 });
  }).toPass({ timeout: 70_000, intervals: [10_000] });
  await expect(page.getByText("You have no staff roles yet", { exact: false })).toBeVisible();
});
