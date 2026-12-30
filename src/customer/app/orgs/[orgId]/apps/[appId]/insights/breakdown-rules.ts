import { Platform, type DimensionPoint, type ErrorPoint, type RuntimeInfo, type RuntimePoint, type UsagePoint } from "@patchpilot/api/customer";
import type { Day } from "@patchpilot/ui/charts";

import { problems } from "../updates/[updateId]/problem-rules";
import { buildLabel } from "./insights-rules";

/** What the Devices section can split installations by. */
export type Dimension = "platform" | "os" | "sdk" | "channel" | "country" | "app_version" | "build";

/** Everything the Devices section reads, as GetAppUsage and GetAppInsights send it. */
export type Sources = { usage: UsagePoint[]; dims: DimensionPoint[]; runtimes: RuntimeInfo[]; runtimePoints: RuntimePoint[] };

/** One value's installations, such as "Android 15" with 40. */
export type Share = { key: string; label: string; installations: number };

/** A line per value over days. */
export type ShareLine = { key: string; label: string; values: number[] };

type Point = { day: Day; key: string; label: string; installations: number };

const platformName = (p: Platform) => (p === Platform.IOS ? "iOS" : "Android");

const regions = new Intl.DisplayNames(["en"], { type: "region" });

/** A country's English name from its ISO code, the code itself if the browser doesn't know it. */
export function countryName(code: string): string {
  try {
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}

/**
 * Usage or dimension points as one shape: OS and app versions are per platform, SDK versions and channels are not.
 * Only the data SDKs send an app version, so installations without one are left out rather than shown as not reported.
 */
function pointsOf(dimension: Dimension, { usage, dims, runtimes, runtimePoints }: Sources): Point[] {
  if (dimension === "build") {
    const info = new Map(runtimes.map((r) => [r.id, r]));
    return runtimePoints.map((r) => ({ day: r.day, key: r.runtimeId, label: buildLabel(info.get(r.runtimeId)), installations: r.installations }));
  }
  if (dimension === "platform") return usage.map((u) => ({ day: u.day, key: platformName(u.platform), label: platformName(u.platform), installations: u.installations }));
  return dims
    .filter((d) => d.dimension === dimension && (d.value || dimension !== "app_version"))
    .map((d) => {
      if (!d.value) return { day: d.day, key: "", label: "Not reported", installations: d.installations };
      if (dimension === "os" || dimension === "app_version") return { day: d.day, key: `${platformName(d.platform)} ${d.value}`, label: `${platformName(d.platform)} ${d.value}`, installations: d.installations };
      const label = dimension === "sdk" ? `SDK ${d.value}` : dimension === "country" ? countryName(d.value) : d.value;
      return { day: d.day, key: d.value, label, installations: d.installations };
    });
}

/** Points added up per key, largest first. */
function totalsOf(points: Point[]): Share[] {
  const by = new Map<string, Share>();
  for (const p of points) {
    const s = by.get(p.key) ?? { key: p.key, label: p.label, installations: 0 };
    s.installations += p.installations;
    by.set(p.key, s);
  }
  return [...by.values()].sort((a, b) => b.installations - a.installations || a.label.localeCompare(b.label));
}

/** Installations per value on the last of `days` that has any, every value listed. */
export function sharesOn(dimension: Dimension, src: Sources, days: Day[]): { day?: Day; rows: Share[] } {
  const all = pointsOf(dimension, src);
  const have = new Set(all.map((p) => p.day));
  const day = [...days].reverse().find((d) => have.has(d));
  return { day, rows: day ? totalsOf(all.filter((p) => p.day === day)) : [] };
}

/** A line per value for the `top` values with the most installations over `days`, the rest added up as "Other". */
export function shareLines(dimension: Dimension, src: Sources, days: Day[], top = 4): ShareLine[] {
  const inRange = new Set(days);
  const all = pointsOf(dimension, src).filter((p) => inRange.has(p.day));
  const kept = totalsOf(all).slice(0, top);
  const line = (keep: (p: Point) => boolean) => {
    const by = new Map<string, number>();
    for (const p of all) if (keep(p)) by.set(p.day, (by.get(p.day) ?? 0) + p.installations);
    return days.map((d) => by.get(d) ?? 0);
  };
  const lines = kept.map((s) => ({ key: s.key || "unknown", label: s.label, values: line((p) => p.key === s.key) }));
  const keys = new Set(kept.map((s) => s.key));
  const other = line((p) => !keys.has(p.key));
  if (other.some((v) => v > 0)) lines.push({ key: "other", label: "Other", values: other });
  return lines;
}

/** A failure or rollback reason in words, as the update's Problems section names it. */
export const reasonLabel = (kind: string, error: string) => problems[`${kind === "download_failed" ? "download" : "rollback"}.${error}`]?.label ?? error;

/** Installations per reason over `days`, largest first. */
export function reasonTotals(errors: ErrorPoint[], days: Day[]): (Share & { kind: string })[] {
  const inRange = new Set(days);
  const by = new Map<string, Share & { kind: string }>();
  for (const e of errors) {
    if (!inRange.has(e.day)) continue;
    const key = `${e.kind}.${e.error}`;
    const r = by.get(key) ?? { key, kind: e.kind, label: reasonLabel(e.kind, e.error), installations: 0 };
    r.installations += e.installations;
    by.set(key, r);
  }
  return [...by.values()].sort((a, b) => b.installations - a.installations || a.label.localeCompare(b.label));
}

/** A line per reason for the `top` reasons over `days`, the rest added up as "Other reasons". */
export function reasonLines(errors: ErrorPoint[], days: Day[], top = 4): ShareLine[] {
  const kept = reasonTotals(errors, days).slice(0, top);
  const keys = new Set(kept.map((r) => r.key));
  const line = (keep: (key: string) => boolean) => {
    const by = new Map<string, number>();
    for (const e of errors) if (keep(`${e.kind}.${e.error}`)) by.set(e.day, (by.get(e.day) ?? 0) + e.installations);
    return days.map((d) => by.get(d) ?? 0);
  };
  const lines = kept.map((r) => ({ key: r.key, label: r.label, values: line((k) => k === r.key) }));
  const other = line((k) => !keys.has(k));
  if (other.some((v) => v > 0)) lines.push({ key: "other", label: "Other reasons", values: other });
  return lines;
}

/** Each update's share of the day's active installations, in percent (one decimal); undefined on days nobody was active. */
export function adoption(usage: UsagePoint[], days: Day[], lines: ShareLine[]): { key: string; label: string; values: (number | undefined)[] }[] {
  const active = new Map<string, number>();
  for (const u of usage) active.set(u.day, (active.get(u.day) ?? 0) + u.installations);
  return lines.map((l) => ({ ...l, values: l.values.map((v, i) => (active.get(days[i]!) ? share(v, active.get(days[i]!)!) : undefined)) }));
}

/** part of whole in percent with one decimal, 0 when whole is 0. */
export const share = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);

/** Installations per update on the last of `days` with reports, every update listed, the store build as "Store build". */
export function updatesOn(usage: UsagePoint[], days: Day[], numberOf: (id: string) => number | undefined): { day?: Day; rows: Share[]; total: number } {
  const have = new Set(usage.map((u) => u.day));
  const day = [...days].reverse().find((d) => have.has(d));
  const rows = totalsOf(
    usage
      .filter((u) => u.day === day)
      .map((u) => {
        const n = numberOf(u.updateId);
        return { day: u.day, key: u.updateId || "store", label: !u.updateId ? "Store build" : n === undefined ? "An update" : `Update #${n}`, installations: u.installations };
      }),
  );
  return { day, rows, total: rows.reduce((n, r) => n + r.installations, 0) };
}
