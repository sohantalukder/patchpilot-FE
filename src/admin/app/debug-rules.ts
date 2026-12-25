import { StaffRole } from "@patchpilot/api/admin";

/** Staff who read request logs and crashes (ADR-0022); the API decides and audits, this only picks what to show. */
export function canReadDebug(roles: StaffRole[]): boolean {
  return roles.includes(StaffRole.SECURITY) || roles.includes(StaffRole.OPERATIONS);
}

/** A stored body for reading: JSON indented, anything else as kept. */
export function prettyBody(body: string): string {
  if (!body) return "";
  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
}

/** Status ranges offered in the search. */
export const statusRanges: Record<string, { min: number; max: number; label: string }> = {
  all: { min: 0, max: 0, label: "Any status" },
  server: { min: 500, max: 599, label: "Server errors (5xx)" },
  client: { min: 400, max: 499, label: "Client errors (4xx)" },
  ok: { min: 200, max: 399, label: "Succeeded (2xx–3xx)" },
};

/** The services that log. */
export const services = ["customer-api", "admin-api", "delivery-api", "worker"];
