import { expect, test } from "@playwright/test";

import { as } from "../lib/actors";
import { urls } from "../lib/env";
import { fixtures } from "../lib/fixtures";

test("security finds a customer action's request ID in Logs, with no cookie or token in what was kept", async ({ browser }) => {
  const f = fixtures();
  const owner = await as(browser, "owner");
  const cookies = (await owner.context().cookies(urls.customer)).map((c) => c.value).filter((v) => v.length >= 16);
  expect(cookies.length, "the owner has a session cookie to look for").toBeGreaterThan(0);

  await owner.goto(`${urls.customer}/orgs/${f.gate.id}/settings`);
  const name = `Gate ${f.stamp} renamed`;
  await owner.getByRole("region", { name: "Display name" }).getByLabel("Organization name").fill(name);
  const [res] = await Promise.all([owner.waitForResponse(/RenameOrganization/), owner.getByRole("button", { name: "Save name" }).click()]);
  expect(res.status()).toBe(200);
  const requestId = res.headers()["x-request-id"]!;
  expect(requestId).toMatch(/^[0-9a-f]{32}$/);

  const security = await as(browser, "security");
  // Requests reach the log store in batches; search until this one is there.
  await expect(async () => {
    await security.goto(`${urls.staff}/logs?request=${requestId}`);
    await expect(security.getByRole("link", { name: /RenameOrganization/ })).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 30_000 });
  await security.getByRole("link", { name: /RenameOrganization/ }).click();
  await expect(security.getByText(`request ${requestId}`)).toBeVisible();
  const main = await security.locator("main").innerText();
  expect(main).toContain(name);
  for (const value of cookies) expect(main.includes(value), "a session cookie value was kept").toBe(false);
  expect(main).not.toMatch(/ppat_[A-Za-z0-9]{8,}|ppwh_[A-Za-z0-9]{8,}|Bearer [A-Za-z0-9]/);

  await security.goto(`${urls.staff}/crashes`);
  await expect(security.getByRole("heading", { name: "Last 7 days" })).toBeVisible();
  await expect(security.getByText("Security and operations staff only.")).toHaveCount(0);
});
