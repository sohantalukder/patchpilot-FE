import { expect, test } from "@playwright/test";

import { rpcData, signInCustomer } from "../lib/auth";
import { customers, urls } from "../lib/env";

// ADR-0003 3e: each person may turn the emailed sign-in code off for ordinary sign-ins. On by default; turning it off
// needs a recent sign-in with the code, and turning it back on brings the code back at the next sign-in.
test("a customer turns the sign-in code off, signs in without it, then turns it back on", async ({ page }) => {
  const who = customers.member;
  await signInCustomer(page, who);
  const { organizations } = await rpcData(page, "customer.v1.Organizations/ListOrganizations", {});
  const orgId: string = organizations[0]?.id ?? (await rpcData(page, "customer.v1.Organizations/CreateOrganization", { name: "Mina's team" })).organization.id;

  await page.goto(`${urls.customer}/orgs/${orgId}/settings/security`);
  await expect(page.getByRole("heading", { name: /Email code at sign-in/ })).toBeVisible();
  await page.getByRole("button", { name: "Turn off" }).click();
  await page.getByRole("button", { name: "Sign in with password only" }).click();
  await expect(page.getByText(/You sign in with your password alone/)).toBeVisible();
  await page.screenshot({ path: ".state/sign-in-code-off.png", fullPage: true });

  try {
    await page.context().clearCookies();
    await signInCustomer(page, who, `/orgs/${orgId}/settings/security`);
    expect(new URL(page.url()).pathname).toBe(`/orgs/${orgId}/settings/security`);
  } finally {
    await page.goto(`${urls.customer}/orgs/${orgId}/settings/security`);
    await page.getByRole("button", { name: "Turn on" }).click();
    await expect(page.getByRole("button", { name: "Turn off" })).toBeVisible();
  }
});
