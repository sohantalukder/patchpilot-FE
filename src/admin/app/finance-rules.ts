import { StaffRole } from "@patchpilot/api/admin";

/** Staff who may read finance; the API decides, this only picks what to show. */
export function canReadFinance(roles: StaffRole[]): boolean {
  return roles.includes(StaffRole.BILLING) || roles.includes(StaffRole.STAFF_ADMIN);
}

/** Staff who may propose, approve and price plan versions and retry events. */
export function canChangeFinance(roles: StaffRole[]): boolean {
  return roles.includes(StaffRole.BILLING);
}

/** US cents as dollars: 2900 → "$29.00". */
export function usd(cents: bigint | number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(cents) / 100);
}

/** An amount in a currency's smallest unit. */
export function money(minor: bigint | number, currency: string): string {
  const fmt = new Intl.NumberFormat("en-US", { style: "currency", currency });
  return fmt.format(Number(minor) / 10 ** (fmt.resolvedOptions().maximumFractionDigits ?? 2));
}

/** A whole number field within bounds, or the reason it isn't one. */
export function wholeNumber(raw: string, min: number, max: number): { value: number } | { error: string } {
  const t = raw.trim().replaceAll(",", "");
  if (!/^\d+$/.test(t)) return { error: "Enter a whole number." };
  const n = Number(t);
  if (n < min || n > max) return { error: `Between ${min.toLocaleString("en-US")} and ${max.toLocaleString("en-US")}.` };
  return { value: n };
}

/** A dollar price ("29" or "29.50") in cents, or the reason it isn't one. */
export function priceCents(raw: string): { value: number } | { error: string } {
  const t = raw.trim().replace(/^\$/, "");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return { error: "Enter dollars, like 29 or 29.50." };
  const cents = Math.round(Number(t) * 100);
  if (cents > 10_000_000) return { error: "At most $100,000 a month." };
  return { value: cents };
}
