import { expect, test } from "@playwright/test";

import { as } from "../lib/actors";
import { urls } from "../lib/env";
import { fixtures } from "../lib/fixtures";

// App framework (ADR-0030): a Flutter app gets Data, not code updates, so its branch of the apps tree has no Updates,
// Releases or Runtimes, and opening one of those pages by URL explains why instead of a 404.

test("a Flutter app's sidebar has Overview, Deployments, Data and Signing keys only", async ({ browser }) => {
  const f = fixtures();
  const owner = await as(browser, "owner");
  const name = `Flutter ${f.stamp}`;
  await owner.goto(`${urls.customer}/orgs/${f.gate.id}`);
  await owner.getByRole("button", { name: "Register app" }).click();
  const form = owner.getByRole("form", { name: "Register an app" });
  await form.getByLabel("App name").fill(name);
  await form.getByRole("radio", { name: /Flutter/ }).check();
  await form.getByLabel("Application ID").fill("com.example.flutterapp");
  await form.getByLabel("Bundle ID").fill("com.example.flutterapp");
  await form.getByRole("button", { name: "Register app" }).click();

  await expect(owner.getByText(`Registered ${name}.`)).toBeVisible();
  await expect(owner.getByText(/patchpilot data schema create/)).toBeVisible();
  await expect(owner.getByText(/--platform android --delivery-url .* --out android\/app\/src\/main\/assets\//)).toBeVisible();
  await owner.getByRole("tab", { name: "iOS" }).click();
  await expect(owner.getByText(/--platform ios --delivery-url .* --out ios\/Runner\//)).toBeVisible();
  await expect(owner.getByRole("link", { name: /Flutter SDK guide/ })).toHaveAttribute("href", /\/docs\/sdk\/flutter$/);
  await owner.getByRole("link", { name: "Open Data" }).click();
  await expect(owner).toHaveURL(/\/apps\/[^/]+\/data$/);

  const sidebar = owner.locator('[data-sidebar="menu-item"]').filter({ has: owner.getByRole("button", { name }) });
  for (const page of ["Overview", "Deployments", "Data", "Signing keys"]) await expect(sidebar.getByRole("link", { name: page, exact: true })).toBeVisible();
  for (const page of ["Updates", "Releases", "Runtimes"]) await expect(sidebar.getByRole("link", { name: page, exact: true })).toHaveCount(0);

  // With nothing deployed yet, the overview and the Deployments page show the CLI steps for each platform.
  const appUrl = owner.url().replace(/\/data$/, "");
  await owner.goto(appUrl);
  await expect(owner.getByRole("heading", { name: "Get started" })).toBeVisible();
  await expect(owner.getByRole("tab", { name: "Android" })).toBeVisible();
  await owner.goto(`${appUrl}/deployments`);
  await expect(owner.getByText(/deploy create --track data/)).toBeVisible();

  await owner.goto(`${appUrl}/releases`);
  await expect(owner.getByText("Code updates are React Native only.")).toBeVisible();
  await expect(owner.getByRole("main").getByRole("link", { name: "Open Data" })).toBeVisible();
});
