import type { DailyActivations } from "@patchpilot/api/customer";
import type { Day } from "@patchpilot/ui/charts";

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Every UTC day of this month up to today, oldest first. */
export function monthToDate(now = new Date()): Day[] {
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  return Array.from({ length: now.getUTCDate() }, (_, i) => iso(start + i * DAY));
}

/** Activations added up day by day, so the line shows the month so far against the plan's limit. */
export function runningTotal(byDay: DailyActivations[], days: Day[]): number[] {
  const per = new Map(byDay.map((d) => [d.day, Number(d.activations)]));
  let sum = 0;
  return days.map((d) => (sum += per.get(d) ?? 0));
}

/**
 * A straight-line estimate of the month's total at today's pace, and the UTC day the limit would be passed, or
 * undefined in the first two days (too little to go on) or with nothing used.
 */
export function projection(used: number, limit: number, now = new Date()): { total: number; passesOn?: Day } | undefined {
  const elapsed = now.getUTCDate();
  if (elapsed < 3 || used <= 0) return undefined;
  const length = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
  const perDay = used / elapsed;
  const total = Math.round(perDay * length);
  if (limit <= 0 || used >= limit || total <= limit) return { total };
  const day = Math.ceil(limit / perDay);
  return { total, passesOn: iso(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), day)) };
}
