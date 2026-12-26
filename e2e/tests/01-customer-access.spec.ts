import { expect, test } from "@playwright/test";

import { as } from "../lib/actors";
import { freshCustomer, rpc } from "../lib/auth";
import { customers, urls } from "../lib/env";
import { fixtures } from "../lib/fixtures";

const refused = (code: string) => ["not_found", "permission_denied"].includes(code);

test("a customer outside an organization gets not found, in the console and from the API", async ({ browser }) => {
  const f = fixtures();
  const member = await as(browser, "member");
  for (const route of ["", "/settings", "/members", "/activity", "/support", `/apps/${f.app.id}`]) {
    await member.goto(`${urls.customer}/orgs/${f.other.id}${route}`);
    await expect(member.getByRole("heading", { name: /^(Organization|App) not found$/ }), route || "/").toBeVisible();
  }
  await expect(member.getByText(f.other.name)).toHaveCount(0);
  for (const [method, body] of [
    ["customer.v1.Organizations/GetOrganization", { organizationId: f.other.id }],
    ["customer.v1.Organizations/ListMembers", { organizationId: f.other.id }],
    ["customer.v1.Apps/ListApps", { organizationId: f.other.id }],
    ["customer.v1.Tickets/ListTickets", { organizationId: f.other.id }],
  ] as const) {
    const res = await rpc(member, method, body, urls.customer);
    expect(refused(res.body.code), `${method}: ${res.status} ${res.body.code}`).toBe(true);
  }
});

test("a developer sees no owner settings or activity, and the API refuses the owner-only calls", async ({ browser }) => {
  const f = fixtures();
  const member = await as(browser, "member");
  await member.goto(`${urls.customer}/orgs/${f.gate.id}/settings/webhooks`);
  await expect(member.getByText("Only owners and admins change organization settings.")).toBeVisible();
  for (const control of ["Save name", "Add endpoint", "Download export"]) await expect(member.getByRole("button", { name: control })).toHaveCount(0);
  await member.goto(`${urls.customer}/orgs/${f.gate.id}/activity`);
  await expect(member.getByText("Only owners and admins see the activity log.")).toBeVisible();

  for (const [method, body] of [
    ["customer.v1.Organizations/ListAuditEvents", { organizationId: f.gate.id, pageSize: 10 }],
    ["customer.v1.Organizations/RenameOrganization", { organizationId: f.gate.id, name: "Taken over" }],
    ["customer.v1.Webhooks/CreateWebhook", { organizationId: f.gate.id, url: "https://example.com/x", eventTypes: ["deployment.paused"] }],
    ["customer.v1.Exports/ExportOrganization", { organizationId: f.gate.id }],
    ["customer.v1.Support/ListGrants", { organizationId: f.gate.id }],
  ] as const) {
    const res = await rpc(member, method, body, urls.customer);
    expect(res.body.code, method).toBe("permission_denied");
  }
});

test("any member reads the app's signing keys, without key material or a way to change them", async ({ browser }) => {
  const f = fixtures();
  const member = await as(browser, "member");
  await member.goto(`${urls.customer}/orgs/${f.gate.id}/apps/${f.app.id}/keys`);
  await expect(member.getByRole("heading", { name: "Root version 1" })).toBeVisible();
  await expect(member.getByRole("button", { name: /^Copy .* key ID$/i })).toHaveCount(3);
  const page = await member.locator("main").innerText();
  expect(page).not.toMatch(/BEGIN (PUBLIC|PRIVATE) KEY/);
  await expect(member.getByText("patchpilot root pull --out current.json")).toBeVisible();
  const roots = await rpc(member, "customer.v1.Apps/ListRoots", { organizationId: f.gate.id, appId: f.app.id }, urls.customer);
  expect(roots.status).toBe(200);
  expect(JSON.stringify(roots.body)).not.toMatch(/"(publicKey|signatures?|payload)"\s*:|BEGIN/);
});

test("an owner exports the organization once, and a second export within 5 minutes is refused", async ({ browser }) => {
  const f = fixtures();
  // Exports need a sign-in within 10 minutes.
  const { page: owner } = await freshCustomer(browser, customers.owner, `/orgs/${f.gate.id}/settings/export`);
  const [download] = await Promise.all([owner.waitForEvent("download"), owner.getByRole("button", { name: "Download export" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^patchpilot-export-.*\.zip$/);
  const zip = await download.createReadStream().then(async (s) => Buffer.concat(await s.toArray()));
  expect(zip.subarray(0, 2).toString()).toBe("PK");
  await expect(owner.getByText(`Saved ${download.suggestedFilename()}.`)).toBeVisible();

  await owner.getByRole("button", { name: "Download export" }).click();
  await expect(owner.locator("#export").getByRole("alert")).toContainText(/5 minutes|try again/i);
});
