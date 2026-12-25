import path from "node:path";
import { fileURLToPath } from "node:url";

/** Local stack only: every address here must be loopback, and setup refuses to run otherwise. */
export const urls = {
  customer: process.env.E2E_CUSTOMER_URL ?? "http://127.0.0.1:3000",
  staff: process.env.E2E_STAFF_URL ?? "http://127.0.0.1:3001",
  keycloak: process.env.E2E_KEYCLOAK_URL ?? "http://127.0.0.1:58080",
  customerApi: process.env.E2E_CUSTOMER_API_URL ?? "http://127.0.0.1:8080",
  delivery: process.env.E2E_DELIVERY_URL ?? "http://127.0.0.1:8082",
};

const here = path.dirname(fileURLToPath(import.meta.url));
export const e2eDir = path.resolve(here, "..");
export const stateDir = path.join(e2eDir, ".state");
export const backendDir = path.resolve(process.env.PATCHPILOT_BE_DIR ?? path.join(e2eDir, "../../patchpilot-BE"));

const loopback = new Set(["127.0.0.1", "localhost", "[::1]"]);

/** Throws unless every target is on this machine, so the setup can never touch a shared or production stack. */
export function assertLocalOnly() {
  for (const [name, raw] of Object.entries(urls)) {
    const host = new URL(raw).hostname;
    if (!loopback.has(host)) throw new Error(`e2e refuses to run: ${name} points at ${host}, not this machine`);
  }
}

export type Person = { username: string; password: string; email: string; firstName: string; lastName: string };

const person = (username: string, firstName: string, lastName: string): Person => ({
  username,
  // Local Keycloak only; same placeholder style as the realm files.
  password: `${username}-local-dev-only`,
  email: `${username}@example.test`,
  firstName,
  lastName,
});

/** Customer realm: the seeded owner and a second member. */
export const customers = {
  owner: { ...person("dev-customer", "Dev", "Customer"), password: "dev-customer-local-dev-only" },
  member: person("e2e-member", "Mina", "Member"),
};

/** The seeded local staff admin (patchpilot-BE docs/ops/staff-bootstrap.sql made it staff_admin); grants the roles below. */
export const staffAdmin = { ...person("dev-staff", "Dev", "Staff"), password: "dev-staff-local-dev-only" };

/** Staff realm: one person per role the gate needs, and one with no role at all. */
export const staff = {
  support: person("e2e-support", "Sam", "Support"),
  security: person("e2e-security", "Sia", "Security"),
  norole: person("e2e-norole", "Nico", "Norole"),
};

/** Roles each staff person must hold, and only these (admin.v1.StaffRole names). */
export const staffRoles: Record<keyof typeof staff, string[]> = {
  support: ["STAFF_ROLE_SUPPORT"],
  security: ["STAFF_ROLE_SECURITY"],
  norole: [],
};

/** The seeded local TOTP secret from the staff realm file (local-dev-only); new staff users get the same one. */
export const totpSecret = "patchpilot-staff-totp-local-dev-only";

export const statePath = (name: string) => path.join(stateDir, `${name}.json`);
