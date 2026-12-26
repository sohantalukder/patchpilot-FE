import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { chromium, type Browser, type Page } from "@playwright/test";

import { rpc, rpcData, signInCustomer, signInStaff } from "./lib/auth";
import { assertLocalOnly, customers, staff, staffAdmin, staffRoles, stateDir, statePath, urls, type Person } from "./lib/env";
import type { Fixtures } from "./lib/fixtures";
import { ensureUser } from "./lib/keycloak";
import { shipToStaging } from "./lib/ship";

/**
 * Prepares the local stack for the gate suite, idempotently: Keycloak users for a second customer and the staff roles,
 * signed-in browser states, staff roles granted by the seeded staff admin through admin.v1.Staff, and fresh
 * organizations with a member, an app and an active staging deployment shipped by the CLI.
 */
export default async function globalSetup() {
  assertLocalOnly();
  mkdirSync(stateDir, { recursive: true });
  await ensureUser("patchpilot-customer", customers.member, false);
  for (const who of Object.values(staff)) await ensureUser("patchpilot-staff", who, true);

  const browser = await chromium.launch();
  try {
    for (const [name, who] of Object.entries(staff)) await signedIn(browser, name, who, "staff");
    await grantStaffRoles(browser);
    const owner = await signedIn(browser, "owner", customers.owner, "customer");
    const member = await signedIn(browser, "member", customers.member, "customer");
    const fixtures = await createOrganizations(owner, member);
    writeFileSync(path.join(stateDir, "fixtures.json"), JSON.stringify(fixtures, null, 2));
  } finally {
    await browser.close();
  }
}

const consoles = {
  customer: { origin: urls.customer, me: "customer.v1.Session/GetMe", signIn: signInCustomer },
  staff: { origin: urls.staff, me: "admin.v1.Session/GetMe", signIn: signInStaff },
};

/**
 * A page signed in as `who`, saved under `name`. A saved session that still works is reused: the APIs allow 10
 * sign-in requests a minute per address, and staff one-time codes can't be spent twice in one 30 s step.
 */
async function signedIn(browser: Browser, name: string, who: Person, side: keyof typeof consoles): Promise<Page> {
  const c = consoles[side];
  if (existsSync(statePath(name))) {
    const page = await (await browser.newContext({ storageState: statePath(name) })).newPage();
    if ((await rpc(page, c.me, {}, c.origin)).status === 200) return page;
    await page.context().close();
  }
  const page = await (await browser.newContext()).newPage();
  await c.signIn(page, who);
  await page.context().storageState({ path: statePath(name) });
  return page;
}

/** Makes each e2e staff person hold exactly their roles; the staff API audits every grant and revoke. */
async function grantStaffRoles(browser: Browser) {
  const admin = await signedIn(browser, "staff-admin", staffAdmin, "staff");
  const changes: [string, string, string][] = [];
  for (const [key, want] of Object.entries(staffRoles)) {
    const who = staff[key as keyof typeof staff];
    // A re-imported local IdP gives the same person a new subject, so several identities can share the email:
    // the one that signed in last is the one this run uses.
    const { staff: found } = await rpcData(admin, "admin.v1.Staff/ListStaff", { search: who.email, pageSize: 200 });
    const m = (found as { email: string; lastLoginTime?: string; identityId: string; roles?: string[] }[])
      .filter((s) => s.email === who.email)
      .sort((a, b) => Date.parse(b.lastLoginTime ?? "0") - Date.parse(a.lastLoginTime ?? "0"))[0];
    if (!m) throw new Error(`${who.email} is not a staff identity after sign-in`);
    const have: string[] = m.roles ?? [];
    for (const role of want.filter((r) => !have.includes(r))) changes.push(["admin.v1.Staff/GrantStaffRole", m.identityId, role]);
    for (const role of have.filter((r) => !want.includes(r))) changes.push(["admin.v1.Staff/RevokeStaffRole", m.identityId, role]);
  }
  await admin.context().close();
  if (changes.length === 0) return;
  // Role changes need a sign-in within the last 10 minutes.
  const page = await (await browser.newContext()).newPage();
  await signInStaff(page, staffAdmin);
  await page.context().storageState({ path: statePath("staff-admin") });
  for (const [method, identityId, role] of changes) await rpcData(page, method, { identityId, role });
  await page.context().close();
}

async function createOrganizations(owner: Page, member: Page): Promise<Fixtures> {
  const stamp = Date.now().toString(36);
  const org = async (name: string) => (await rpcData(owner, "customer.v1.Organizations/CreateOrganization", { name })).organization;
  const gate = await org(`Gate ${stamp}`);
  const other = await org(`Gate private ${stamp}`);

  const invite = await rpcData(owner, "customer.v1.Organizations/CreateInvitation", { organizationId: gate.id, email: customers.member.email, role: "ROLE_DEVELOPER" });
  await rpcData(member, "customer.v1.Organizations/AcceptInvitation", { token: invite.token });

  const slug = `gate-${stamp}`;
  const app = (
    await rpcData(owner, "customer.v1.Apps/CreateApp", {
      organizationId: gate.id,
      name: `Gate app ${stamp}`,
      slug,
      platforms: [{ platform: "PLATFORM_ANDROID", storeId: `com.example.gate${stamp}` }],
    })
  ).app;
  const token = await rpcData(owner, "customer.v1.ApiTokens/CreateApiToken", {
    organizationId: gate.id,
    name: `Gate CLI ${stamp}`,
    scopes: ["apps:read", "releases:write", "artifacts:write", "roots:write", "updates:write", "deployments:write"],
    lifetimeDays: 1,
  });
  const deploymentId = shipToStaging(slug, token.secret);
  return { stamp, gate: { id: gate.id, name: gate.name }, other: { id: other.id, name: other.name }, app: { id: app.id, name: app.name }, deploymentId };
}
