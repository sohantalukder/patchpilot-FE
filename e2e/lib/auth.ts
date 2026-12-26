import { createHmac } from "node:crypto";

import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";

import { totpSecret, urls, type Person } from "./env";

/** The current 6-digit code for the local staff TOTP secret (HMAC-SHA256, 30 s steps, as the realm file sets). */
export function totp(now = Date.now()): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 30000)));
  const mac = createHmac("sha256", totpSecret).update(counter).digest();
  const o = mac[mac.length - 1]! & 15;
  return String((mac.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, "0");
}

/** Opens the console's sign-in. The APIs allow 10 sign-in requests a minute per address; past that, wait the minute out. */
async function startLogin(page: Page, origin: string, returnTo: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await page.goto(`${origin}/api/v1/auth/login?${new URLSearchParams({ returnTo })}`);
    if (res?.status() !== 429) return;
    await page.waitForTimeout(61_000);
  }
}

async function fillKeycloak(page: Page, who: Person) {
  await page.waitForURL((u) => u.origin === urls.keycloak);
  await page.locator("#username").fill(who.username);
  await page.locator("#password").fill(who.password);
  await page.locator("#kc-login").click();
}

/** Signs a customer in through the console's OIDC flow and waits for the console to know them. */
export async function signInCustomer(page: Page, who: Person, returnTo = "/") {
  const since = Date.now() - 2000;
  await startLogin(page, urls.customer, returnTo);
  await fillKeycloak(page, who);
  await backAt(page, urls.customer, who);
  if (new URL(page.url()).pathname === "/sign-in/verify") await enterEmailCode(page, who, since);
  await expectSignedIn(page, urls.customer, "customer.v1.Session/GetMe");
}

/** Mailpit, the local mail catcher (patchpilot-BE infra/docker/compose.yaml). */
const mailpit = process.env.E2E_MAILPIT_URL ?? "http://127.0.0.1:58025";

/** The newest sign-in code mailed to `who` since `since` (ms). */
export async function emailCode(page: Page, who: Person, since: number): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const res = await page.request.get(`${mailpit}/api/v1/search?query=${encodeURIComponent(`to:${who.email} subject:"sign-in code"`)}`);
    const list = (await res.json()) as { messages: { Subject: string; Created: string }[] };
    const m = list.messages.find((x) => Date.parse(x.Created) >= since);
    const code = m?.Subject.match(/\d{6}/)?.[0];
    if (code) return code;
    await page.waitForTimeout(250);
  }
  throw new Error(`no sign-in code mailed to ${who.email}`);
}

/** Finishes a sign-in on the code page with the code from the email. */
async function enterEmailCode(page: Page, who: Person, since: number) {
  await page.getByLabel("Sign-in code").fill(await emailCode(page, who, since));
  await page.waitForURL((u) => u.origin === urls.customer && u.pathname !== "/sign-in/verify");
}

/** Signs staff in with password and one-time code. Codes are single use, so it never submits one about to roll over. */
export async function signInStaff(page: Page, who: Person, returnTo = "/") {
  await startLogin(page, urls.staff, returnTo);
  await fillKeycloak(page, who);
  // Keycloak refuses a code this user already spent in the same 30 s step (an earlier run); then wait for the next one.
  for (let attempt = 0; ; attempt++) {
    await page.locator("#otp").waitFor();
    if (30 - (Math.floor(Date.now() / 1000) % 30) < 5) await page.waitForTimeout(6000);
    await page.locator("#otp").fill(totp());
    await page.locator("#kc-login").click();
    await page.waitForURL((u) => u.origin === urls.staff, { timeout: 8000 }).catch(() => {});
    if (new URL(page.url()).origin !== urls.keycloak || attempt === 1) break;
    await page.waitForTimeout((30 - (Math.floor(Date.now() / 1000) % 30) + 1) * 1000);
  }
  await backAt(page, urls.staff, who);
  await expectSignedIn(page, urls.staff, "admin.v1.Session/GetMe");
}

/** Waits for the IdP to send the browser back to the console; on failure says what the page showed. */
async function backAt(page: Page, origin: string, who: Person) {
  await page.waitForURL((u) => u.origin === origin && !u.pathname.startsWith("/api/")).catch(async (err) => {
    const shown = (await page.locator("body").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 300);
    throw new Error(`${who.username} sign-in stuck at ${page.url()}: ${shown}`, { cause: err });
  });
}

async function expectSignedIn(page: Page, origin: string, method: string) {
  const res = await rpc(page, method, {}, origin);
  expect(res.status, `${method} after sign-in`).toBe(200);
}

/** A fresh browser context signed in as a customer, for steps that need a recent sign-in (consent, export). */
export async function freshCustomer(browser: Browser, who: Person, returnTo = "/"): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await signInCustomer(page, who, returnTo);
  return { context, page };
}

export type RpcResult = { status: number; body: any; requestId: string };

/**
 * Calls a Connect RPC from inside the page, exactly as the console does: same origin, the session cookie, JSON.
 * The page must be on `origin` already (or is taken there).
 */
export async function rpc(page: Page, method: string, body: unknown, origin = new URL(page.url()).origin): Promise<RpcResult> {
  if (new URL(page.url()).origin !== origin) await page.goto(`${origin}/`);
  return page.evaluate(
    async ([m, b]) => {
      const res = await fetch(`/api/${m}`, { method: "POST", headers: { "Content-Type": "application/json", "Connect-Protocol-Version": "1" }, body: JSON.stringify(b), credentials: "same-origin" });
      const text = await res.text();
      let parsed: unknown = text;
      try {
        parsed = JSON.parse(text);
      } catch {}
      return { status: res.status, body: parsed, requestId: res.headers.get("X-Request-Id") ?? "" };
    },
    [method, body] as const,
  );
}

/** The RPC's data, or a thrown error with the problem it returned. */
export async function rpcData(page: Page, method: string, body: unknown, origin?: string): Promise<any> {
  const res = await rpc(page, method, body, origin);
  if (res.status !== 200) throw new Error(`${method} → ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.data;
}
