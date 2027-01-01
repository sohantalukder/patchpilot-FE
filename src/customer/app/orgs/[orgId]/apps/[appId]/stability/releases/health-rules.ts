import type { ReleaseHealth } from "@patchpilot/api/customer";

type Tone = "success" | "neutral" | "outline";

/** A release's stage as a worded badge (ADR-0049 §5). */
export function stageLabel(stage: string): { label: string; tone: Tone } {
  if (stage === "adopted") return { label: "Adopted", tone: "success" };
  if (stage === "replaced") return { label: "Replaced", tone: "neutral" };
  return { label: "Low adoption", tone: "outline" };
}

/** The share of n that isn't bad, as a percentage; undefined without any. */
export function freeRate(n: bigint | number, bad: bigint | number): number | undefined {
  const total = Number(n);
  return total > 0 ? (100 * (total - Number(bad))) / total : undefined;
}

/** A rate as shown: two decimals and a percent sign, or a dash. */
export function rateText(rate: number | undefined): string {
  return rate === undefined ? "—" : `${rate.toFixed(2)}%`;
}

/** The difference between two rates in points, signed: "+1.32 pts". */
export function pointsText(a: number | undefined, b: number | undefined): string {
  if (a === undefined || b === undefined) return "";
  const d = a - b;
  return `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(2)} pts`;
}

/** The median crash-free session rate of releases with sessions, to mark the ones below it. */
export function medianRate(releases: Pick<ReleaseHealth, "sessions" | "crashed">[]): number | undefined {
  const rates = releases.map((r) => freeRate(r.sessions, r.crashed)).filter((r): r is number => r !== undefined).sort((a, b) => a - b);
  if (rates.length === 0) return undefined;
  const mid = Math.floor(rates.length / 2);
  return rates.length % 2 ? rates[mid] : (rates[mid - 1]! + rates[mid]!) / 2;
}

/** A session length in words: 42s, 3m 40s, 1h 05m. */
export function lengthText(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}m`;
}

/** The Releases page's state, as its URL keeps it. */
export type HealthView = { days: number; platform: string; channel: string; sort: "version" | "adoption" | "crashFree" | "sessions" };

export const periods = [1, 7, 14, 30, 90];
const sorts = ["version", "adoption", "crashFree", "sessions"] as const;

/** The view from the page URL, defaults for anything missing or unknown. */
export function viewFromUrl(search: string): HealthView {
  const p = new URLSearchParams(search);
  const days = Number(p.get("days"));
  const platform = p.get("platform") ?? "";
  const sort = p.get("sort") ?? "";
  return {
    days: periods.includes(days) ? days : 14,
    platform: ["android", "ios"].includes(platform) ? platform : "",
    channel: (p.get("channel") ?? "").slice(0, 100),
    sort: (sorts as readonly string[]).includes(sort) ? (sort as HealthView["sort"]) : "version",
  };
}

/** The URL search for a view, other parameters kept, defaults left out. */
export function viewToUrl(search: string, v: HealthView): string {
  const p = new URLSearchParams(search);
  const set = (k: string, value: string, fallback: string) => (value === fallback ? p.delete(k) : p.set(k, value));
  set("days", String(v.days), "14");
  set("platform", v.platform, "");
  set("channel", v.channel, "");
  set("sort", v.sort, "version");
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Releases in the chosen order; the API returns newest version first. */
export function sortReleases<T extends Pick<ReleaseHealth, "adoption" | "sessions" | "crashed">>(list: T[], sort: HealthView["sort"]): T[] {
  if (sort === "version") return list;
  const key = (r: T) => (sort === "adoption" ? r.adoption : sort === "sessions" ? Number(r.sessions) : (freeRate(r.sessions, r.crashed) ?? -1));
  return [...list].sort((a, b) => key(b) - key(a));
}
