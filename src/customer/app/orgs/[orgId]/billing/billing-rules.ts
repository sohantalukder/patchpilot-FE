import { timestampDate, type Timestamp } from "@bufbuild/protobuf/wkt";

/** A monthly list price in US cents: "$29", "Free". */
export function priceLabel(cents: number): string {
  if (cents === 0) return "Free";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);
}

/** An invoice total in its currency's smallest unit. */
export function moneyLabel(minor: bigint | number, currency: string): string {
  const fmt = new Intl.NumberFormat("en-US", { style: "currency", currency });
  const digits = fmt.resolvedOptions().maximumFractionDigits ?? 2;
  return fmt.format(Number(minor) / 10 ** digits);
}

/** "2026-12" as "December 2026". */
export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  if (!y || !m) return month;
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
}

/** How full a limit is: 0 to 100 for the bar, and whether it went past. */
export function meter(used: number, limit: number): { percent: number; over: boolean } {
  if (limit <= 0) return { percent: used > 0 ? 100 : 0, over: used > 0 };
  return { percent: Math.min(100, Math.round((used / limit) * 100)), over: used > limit };
}

const statuses: Record<string, string> = {
  active: "Active",
  trialing: "Trial",
  past_due: "Payment failed",
  paused: "Paused",
  canceled: "Canceled",
};

/** Paddle's subscription status in the console's words. */
export function statusLabel(status: string): string {
  return statuses[status] ?? status;
}

export type QuotaNotice = { tone: "warning" | "stopped"; title: string; body: string };

/**
 * What the activations limit means for publishing right now (ADR-0019 §4): nothing while under it, a warning
 * during the 7-day grace, a stop after it. Existing deployments, rollbacks and withdraws always keep working.
 */
export function quotaNotice(overSince: Timestamp | undefined, restrictAt: Timestamp | undefined, now = new Date()): QuotaNotice | null {
  if (!overSince || !restrictAt) return null;
  const at = timestampDate(restrictAt);
  const when = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(at);
  if (at > now) {
    return {
      tone: "warning",
      title: "This month's activations passed the plan's limit.",
      body: `New deployments keep working until ${when}. After that, new updates wait for next month or a bigger plan. Live updates, rollbacks and withdraws are never stopped.`,
    };
  }
  return {
    tone: "stopped",
    title: "New updates are on hold until next month.",
    body: "This month's activations passed the plan's limit and the 7-day grace ended. Devices keep their live updates, and rollbacks and withdraws still work. A bigger plan lifts the hold now.",
  };
}
