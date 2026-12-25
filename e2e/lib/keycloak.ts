import { totpSecret, urls, type Person } from "./env";

// The local Keycloak bootstrap admin from patchpilot-BE infra/docker/compose.yaml (a local-dev-only placeholder).
const admin = { username: "admin", password: "keycloak-admin-local-dev-only" };

async function adminToken(): Promise<string> {
  const res = await fetch(`${urls.keycloak}/realms/master/protocol/openid-connect/token`, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "password", client_id: "admin-cli", ...admin }),
  });
  if (!res.ok) throw new Error(`Keycloak admin sign-in: ${res.status}`);
  return (await res.json()).access_token;
}

/**
 * Creates the user in the realm unless it exists. Staff get the realm's seeded TOTP secret, so `totp()` signs them in.
 * Keycloak re-imports its realms on restart, which drops these users; the next run creates them again.
 */
export async function ensureUser(realm: string, who: Person, withOtp: boolean) {
  const token = await adminToken();
  const auth = { Authorization: `Bearer ${token}` };
  const base = `${urls.keycloak}/admin/realms/${realm}/users`;
  const found = await fetch(`${base}?${new URLSearchParams({ username: who.username, exact: "true" })}`, { headers: auth });
  if (!found.ok) throw new Error(`Keycloak user lookup: ${found.status}`);
  if ((await found.json()).length > 0) return;
  const credentials: object[] = [{ type: "password", value: who.password, temporary: false }];
  if (withOtp) {
    credentials.push({
      type: "otp",
      userLabel: "e2e TOTP",
      secretData: JSON.stringify({ value: totpSecret }),
      credentialData: JSON.stringify({ subType: "totp", digits: 6, counter: 0, period: 30, algorithm: "HmacSHA256" }),
    });
  }
  const res = await fetch(base, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ username: who.username, email: who.email, emailVerified: true, enabled: true, firstName: who.firstName, lastName: who.lastName, credentials }),
  });
  if (res.status !== 201) throw new Error(`Keycloak create ${who.username}: ${res.status} ${await res.text()}`);
}
