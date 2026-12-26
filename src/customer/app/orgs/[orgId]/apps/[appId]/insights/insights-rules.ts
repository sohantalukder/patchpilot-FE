import { Platform, type FunnelPoint, type Plan, type ReachPoint, type RuntimeInfo, type RuntimePoint, type UsagePoint } from "@patchpilot/api/customer";
import type { Day } from "@patchpilot/ui/charts";

/** A range of UTC days, both ends included. */
export type Period = { start: Day; end: Day };

/** The ranges offered above the chart; longer ones than the plan keeps are shown locked. */
export const presets = [
  { key: "7d", label: "7 days", days: 7 },
  { key: "30d", label: "30 days", days: 30 },
  { key: "90d", label: "90 days", days: 90 },
  { key: "12m", label: "12 months", days: 365 },
] as const;

const DAY = 86_400_000;
const ms = (d: Day) => Date.parse(`${d}T00:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Today as a UTC day. */
export const todayOf = (now = new Date()): Day => iso(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

/** How many days a period has. */
export const lengthOf = (p: Period) => Math.round((ms(p.end) - ms(p.start)) / DAY) + 1;

/** Every day of a period, oldest first. */
export const daysOf = (p: Period): Day[] => Array.from({ length: lengthOf(p) }, (_, i) => iso(ms(p.start) + i * DAY));

/** The last `days` days ending today. */
export const lastPeriod = (days: number, today: Day): Period => ({ start: iso(ms(today) - (days - 1) * DAY), end: today });

/** The same number of days just before a period. */
export const previousOf = (p: Period): Period => ({ start: iso(ms(p.start) - lengthOf(p) * DAY), end: iso(ms(p.start) - DAY) });

/** The first day the plan shows. */
export const windowStart = (retainedDays: number, today: Day): Day => iso(ms(today) - (retainedDays - 1) * DAY);

/** How many days back from today one read must reach to cover the period, and its comparison when asked. */
export function requestDays(p: Period, compare: boolean, today: Day): number {
  const from = compare ? previousOf(p).start : p.start;
  return Math.min(730, Math.round((ms(today) - ms(from)) / DAY) + 1);
}

/** The cheapest purchasable plan whose analytics window covers `days`, for a locked range's label. */
export function unlockingPlan(days: number, plans: Plan[]): string | undefined {
  return [...plans].filter((p) => p.purchasable && p.retentionDays >= days).sort((a, b) => a.priceCents - b.priceCents)[0]?.name;
}

/** Values per day of `days`, summing what `pick` returns for each point; days without points are 0. */
function perDay<T extends { day: string }>(points: T[], days: Day[], pick: (p: T) => number, keep: (p: T) => boolean = () => true): number[] {
  const by = new Map<string, number>();
  for (const p of points) if (keep(p)) by.set(p.day, (by.get(p.day) ?? 0) + pick(p));
  return days.map((d) => by.get(d) ?? 0);
}

/** Active installations per day. */
export const activePerDay = (points: UsagePoint[], days: Day[]) => perDay(points, days, (p) => p.installations);

/** Active installations per day on one platform. */
export const activeOn = (points: UsagePoint[], days: Day[], platform: Platform) =>
  perDay(points, days, (p) => p.installations, (p) => p.platform === platform);

export type UpdateLine = { key: string; label: string; values: number[] };

/**
 * Active installations per day split by what they ran: the three most-run updates, the store build, and the rest as
 * "Other", so the chart never needs more than five colors. `numberOf` names an update ("" is the store build).
 */
export function byUpdate(points: UsagePoint[], days: Day[], numberOf: (updateId: string) => number | undefined): UpdateLine[] {
  const inRange = new Set(days);
  const totals = new Map<string, number>();
  for (const p of points) if (p.updateId && inRange.has(p.day)) totals.set(p.updateId, (totals.get(p.updateId) ?? 0) + p.installations);
  const top = [...totals].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);
  const lines: UpdateLine[] = top.map((id) => {
    const n = numberOf(id);
    return { key: id, label: n === undefined ? "An update" : `Update #${n}`, values: perDay(points, days, (p) => p.installations, (p) => p.updateId === id) };
  });
  lines.push({ key: "store", label: "Store build", values: perDay(points, days, (p) => p.installations, (p) => p.updateId === "") });
  const other = perDay(points, days, (p) => p.installations, (p) => p.updateId !== "" && !top.includes(p.updateId));
  if (other.some((v) => v > 0)) lines.push({ key: "other", label: "Other updates", values: other });
  return lines;
}

/** Downloads and failed downloads per day. */
export const deliveryPerDay = (delivery: FunnelPoint[], days: Day[]) => ({
  downloaded: perDay(delivery, days, (p) => p.downloaded),
  failed: perDay(delivery, days, (p) => p.downloadFailed),
});

export type DeliveryTotals = { downloaded: number; failed: number; started: number; rolledBack: number };

/** Delivery added up over a period. */
export function deliveryTotals(delivery: FunnelPoint[], p: Period): DeliveryTotals {
  const t = { downloaded: 0, failed: 0, started: 0, rolledBack: 0 };
  for (const d of delivery) {
    if (d.day < p.start || d.day > p.end) continue;
    t.downloaded += d.downloaded;
    t.failed += d.downloadFailed;
    t.started += d.started;
    t.rolledBack += d.rolledBack;
  }
  return t;
}

/** Percentage change from `before` to `now`, rounded; undefined without a base. */
export function changeOf(now: number | undefined, before: number | undefined): number | undefined {
  if (now === undefined || !before) return undefined;
  return Math.round(((now - before) / before) * 100);
}

/** part of whole as "1.2%", or undefined when whole is 0. */
export function percent(part: number, whole: number): string | undefined {
  return whole ? `${Math.round((part / whole) * 1000) / 10}%` : undefined;
}

export type VersionRow = { key: string; label: string; platform: string; installations: number };

/** Installations per runtime on the last day of the period that has reports, largest first, labelled by version. */
export function versionsInUse(runtimes: RuntimeInfo[], points: RuntimePoint[], p: Period): { day?: Day; rows: VersionRow[] } {
  const inRange = points.filter((r) => r.day >= p.start && r.day <= p.end);
  const day = inRange.reduce<Day | undefined>((m, r) => (m === undefined || r.day > m ? r.day : m), undefined);
  if (!day) return { rows: [] };
  const info = new Map(runtimes.map((r) => [r.id, r]));
  const rows = inRange
    .filter((r) => r.day === day)
    .map((r) => {
      const rt = info.get(r.runtimeId);
      const versions = rt?.versions.length ? rt.versions.slice(0, 3).join(", ") + (rt.versions.length > 3 ? "…" : "") : "No store release recorded";
      return {
        key: r.runtimeId,
        label: rt ? `${versions} · React Native ${rt.frameworkVersion}` : "Unknown build",
        platform: rt?.platform === Platform.IOS ? "iOS" : "Android",
        installations: r.installations,
      };
    })
    .sort((a, b) => b.installations - a.installations);
  return { day, rows };
}

/** What the main chart counts: installations active that day, over 7 or 28 days, or new that day. */
export type Measure = "daily" | "weekly" | "monthly" | "new";

const pickReach: Record<Exclude<Measure, "daily">, (r: ReachPoint) => number> = {
  weekly: (r) => r.active7d,
  monthly: (r) => r.active28d,
  new: (r) => r.newInstallations,
};

/** One reach measure per day; days without a reach row are 0. */
export function reachPerDay(reach: ReachPoint[], days: Day[], measure: Exclude<Measure, "daily">): number[] {
  const by = new Map(reach.map((r) => [r.day, pickReach[measure](r)]));
  return days.map((d) => by.get(d) ?? 0);
}

/** The reach row of the last day of a period that has one. */
export function reachAt(reach: ReachPoint[], p: Period): ReachPoint | undefined {
  return reach.filter((r) => r.day >= p.start && r.day <= p.end).reduce<ReachPoint | undefined>((m, r) => (m === undefined || r.day > m.day ? r : m), undefined);
}

/** New installations added up over a period. */
export const newIn = (reach: ReachPoint[], p: Period) => reach.filter((r) => r.day >= p.start && r.day <= p.end).reduce((n, r) => n + r.newInstallations, 0);
