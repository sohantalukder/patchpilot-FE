import { expect, test } from "@playwright/test";

import { rpcData, signInCustomer } from "../lib/auth";
import { customers, urls } from "../lib/env";

// ADR-0026 amendment: each member chooses which alert emails they get, per organization; the choice is saved at once
// and kept.
test("a member turns an alert email on, sees it kept after a reload, and turns everything off", async ({ page }) => {
  const who = customers.owner;
  await signInCustomer(page, who);
  const { organizations } = await rpcData(page, "customer.v1.Organizations/ListOrganizations", {});
  const orgId: string = organizations[0].id;

  await page.goto(`${urls.customer}/orgs/${orgId}/settings/notifications`);
  await expect(page.getByRole("heading", { name: "Notifications", level: 1 })).toBeVisible();
  const paused = page.getByRole("switch", { name: "Email me: Deployment paused" });
  if ((await paused.getAttribute("aria-checked")) === "true") {
    await page.getByRole("button", { name: "Turn all off" }).click();
    await expect(paused).toHaveAttribute("aria-checked", "false");
  }
  await paused.click();
  await expect(page.getByText("1 on · Saved")).toBeVisible();
  await page.screenshot({ path: ".state/notifications.png", fullPage: true });

  await page.reload();
  await expect(page.getByRole("switch", { name: "Email me: Deployment paused" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Turn all off" }).click();
  await expect(page.getByText("All off · Saved")).toBeVisible();
  await expect(page.getByRole("switch", { name: "Email me: Deployment paused" })).toHaveAttribute("aria-checked", "false");
});
