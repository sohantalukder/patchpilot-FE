import { Platform, type FunnelPoint, type UsagePoint } from "@patchpilot/api/customer";
import { lastDays, type Day } from "@patchpilot/ui/charts";

/** Active installations per day for the last `days` days, 0 where nothing was reported. */
export function dailyTotals(points: UsagePoint[], days: number, today = new Date()): { day: Day; value: number }[] {
  const byDay = new Map<string, number>();
  for (const p of points) byDay.set(p.day, (byDay.get(p.day) ?? 0) + p.installations);
  return lastDays(days, today).map((day) => ({ day, value: byDay.get(day) ?? 0 }));
}

export type DaySummary = {
  day: Day;
  total: number;
  android: number;
  ios: number;
  /** Installations per update ("" is the bundle built into the app), largest first. */
  updates: { updateId: string; installations: number }[];
};

/** The most recent day with reports, or undefined when there are none. */
export function latestDay(points: UsagePoint[]): DaySummary | undefined {
  const day = points.reduce<string | undefined>((max, p) => (max === undefined || p.day > max ? p.day : max), undefined);
  if (day === undefined) return undefined;
  const today = points.filter((p) => p.day === day);
  const sum = (ps: UsagePoint[]) => ps.reduce((n, p) => n + p.installations, 0);
  const byUpdate = new Map<string, number>();
  for (const p of today) byUpdate.set(p.updateId, (byUpdate.get(p.updateId) ?? 0) + p.installations);
  return {
    day,
    total: sum(today),
    android: sum(today.filter((p) => p.platform === Platform.ANDROID)),
    ios: sum(today.filter((p) => p.platform === Platform.IOS)),
    updates: [...byUpdate].map(([updateId, installations]) => ({ updateId, installations })).sort((a, b) => b.installations - a.installations),
  };
}

export type Funnel = { downloaded: number; downloadFailed: number; started: number; healthy: number; rolledBack: number };

/** An update's funnel over every day and platform. */
export function funnelTotals(points: FunnelPoint[]): Funnel {
  return points.reduce<Funnel>(
    (f, p) => ({
      downloaded: f.downloaded + p.downloaded,
      downloadFailed: f.downloadFailed + p.downloadFailed,
      started: f.started + p.started,
      healthy: f.healthy + p.healthy,
      rolledBack: f.rolledBack + p.rolledBack,
    }),
    { downloaded: 0, downloadFailed: 0, started: 0, healthy: 0, rolledBack: 0 },
  );
}

/** part/started as a percentage label, or undefined below the sample a rate needs. */
export function rateLabel(part: number, started: number, minSample: number): string | undefined {
  if (started < minSample || started === 0) return undefined;
  return `${Math.round((part / started) * 1000) / 10}%`;
}
