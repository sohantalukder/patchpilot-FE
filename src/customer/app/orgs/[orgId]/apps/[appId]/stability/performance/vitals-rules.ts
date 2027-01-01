import type { VitalStart } from "@patchpilot/api/customer";

/** A part of a whole as a percentage with one decimal, or a dash without a whole. */
export function shareText(part: bigint | number, whole: bigint | number): string {
  const w = Number(whole);
  return w > 0 ? `${((100 * Number(part)) / w).toFixed(1)}%` : "—";
}

/** A duration in ms as people read it: 640 ms, 1.2 s. */
export function msText(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

/** App starts split into the overall row of each kind and its rows by release. */
export function startGroups(starts: VitalStart[]): { op: string; label: string; all?: VitalStart; releases: VitalStart[] }[] {
  return [
    { op: "app.start.cold", label: "Cold start" },
    { op: "app.start.warm", label: "Warm start" },
  ].map((k) => ({ ...k, all: starts.find((s) => s.op === k.op && s.version === ""), releases: starts.filter((s) => s.op === k.op && s.version !== "") }));
}

/** The Performance page's state, as its URL keeps it. */
export type VitalsView = { days: number; platform: string; version: string };

export const vitalsPeriods = [1, 7, 14, 30];

export function vitalsFromUrl(search: string): VitalsView {
  const p = new URLSearchParams(search);
  const days = Number(p.get("days"));
  const platform = p.get("platform") ?? "";
  return { days: vitalsPeriods.includes(days) ? days : 7, platform: ["android", "ios"].includes(platform) ? platform : "", version: (p.get("release") ?? "").slice(0, 64) };
}

export function vitalsToUrl(search: string, v: VitalsView): string {
  const p = new URLSearchParams(search);
  const set = (k: string, value: string, fallback: string) => (value === fallback ? p.delete(k) : p.set(k, value));
  set("days", String(v.days), "7");
  set("platform", v.platform, "");
  set("release", v.version, "");
  const s = p.toString();
  return s ? `?${s}` : "";
}
