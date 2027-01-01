import type { BuildSize, SizePart } from "@patchpilot/api/customer";

/** Bytes as people read build sizes: 43.3 MB, 512 KB, 900 B (decimal units, as the stores show them). */
export function sizeText(bytes: bigint | number): string {
  const n = Number(bytes);
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} GB`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} MB`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} KB`;
  return `${n} B`;
}

/** The change from the previous build: "+1.5 MB", "−0.3 MB", "0", or "" with no previous build (-1). */
export function deltaText(now: bigint | number, prev: bigint | number): string {
  if (Number(prev) < 0) return "";
  const d = Number(now) - Number(prev);
  if (d === 0) return "0";
  return `${d > 0 ? "+" : "−"}${sizeText(Math.abs(d))}`;
}

/** A build as its table row names it: "4.2.0 (412)". */
export function buildName(b: Pick<BuildSize, "appVersion" | "appBuild">): string {
  return `${b.appVersion} (${b.appBuild})`;
}

/** The previous build of the same platform in the list, when the list holds it. */
export function previousOf(builds: BuildSize[], b: BuildSize): BuildSize | undefined {
  return builds.find((x) => x.platform === b.platform && x.appVersion === b.prevVersion && x.appBuild === b.prevBuild);
}

/** Each category of a build with the previous build's download size for the same category (-1 when it had none). */
export function compareCategories(b: BuildSize, prev: BuildSize | undefined): { part: SizePart; prev: number }[] {
  return b.categories.map((part) => ({ part, prev: prev ? Number(prev.categories.find((c) => c.name === part.name)?.download ?? 0) : -1 }));
}
