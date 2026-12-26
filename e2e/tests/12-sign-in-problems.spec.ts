import { expect, test } from "@playwright/test";

import { customers, urls } from "../lib/env";

// A failed sign-in lands on a page that explains it, never a JSON error, and "Use a different account" on the code
// page shows the sign-in provider's login form instead of signing the remembered account in again.

test("a stale sign-in callback shows the problem page with a way back in", async ({ page }) => {
  await page.goto(`${urls.customer}/api/v1/auth/callback?code=stale&state=stale-state`);
  await expect(page).toHaveURL(/\/sign-in\/problem\?reason=expired$/);
  await expect(page.getByRole("heading", { name: "That sign-in didn't finish" })).toBeVisible();
  await page.screenshot({ path: ".state/sign-in-problem.png" });
  await page.getByRole("link", { name: /Sign in again/ }).click();
  await page.waitForURL((u) => u.origin === urls.keycloak);
  await expect(page.locator("#username")).toBeVisible();
});

test("staff get the same page for a cancelled sign-in", async ({ page }) => {
  await page.goto(`${urls.staff}/api/v1/auth/callback?error=access_denied&state=x`);
  await expect(page.getByRole("heading", { name: "Sign-in was cancelled" })).toBeVisible();
});

test("use a different account opens the provider's login form while it still remembers the first one", async ({ page }) => {
  const who = customers.member;
  await page.goto(`${urls.customer}/api/v1/auth/login?returnTo=%2F`);
  await page.locator("#username").fill(who.username);
  await page.locator("#password").fill(who.password);
  await page.locator("#kc-login").click();
  await page.waitForURL((u) => u.origin === urls.customer && u.pathname === "/sign-in/verify");
  await page.getByRole("link", { name: "Use a different account" }).click();
  await page.waitForURL((u) => u.origin === urls.keycloak);
  await expect(page.locator("#password")).toBeVisible();
});
