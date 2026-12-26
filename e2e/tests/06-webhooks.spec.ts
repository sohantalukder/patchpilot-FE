import { expect, test } from "@playwright/test";

import { as } from "../lib/actors";
import { urls } from "../lib/env";
import { fixtures } from "../lib/fixtures";

test("an owner adds a webhook: a private address is refused, a public one shows its secret once", async ({ browser }) => {
  const f = fixtures();
  const owner = await as(browser, "owner");
  await owner.goto(`${urls.customer}/orgs/${f.gate.id}/settings/webhooks`);
  const hooks = owner.locator("main");
  const url = hooks.getByLabel("Endpoint URL");

  await url.fill("https://10.0.0.8/patchpilot");
  await hooks.getByRole("button", { name: "Add endpoint" }).click();
  await expect(hooks.getByText(/PatchPilot can't send to this URL/)).toBeVisible();

  const endpoint = `https://example.com/patchpilot-${f.stamp}`;
  await url.fill(endpoint);
  await hooks.getByRole("button", { name: "Add endpoint" }).click();
  await expect(hooks.getByText("Endpoint added.")).toBeVisible();
  const secret = await hooks.getByLabel("Signing secret").inputValue();
  expect(secret).toMatch(/^ppwh_/);
  await hooks.getByRole("button", { name: "Done" }).click();

  const listed = hooks.getByRole("list", { name: "Webhook endpoints" }).getByRole("listitem").filter({ hasText: endpoint });
  await expect(listed).toContainText("Secret ppwh_");
  for (const page of [owner, (await owner.reload(), owner)]) {
    await expect(page.locator("#webhooks").getByText(endpoint)).toBeVisible();
    expect(await page.content(), "the full secret is never shown again").not.toContain(secret);
  }
});
