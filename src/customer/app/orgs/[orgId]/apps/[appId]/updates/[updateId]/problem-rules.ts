import { Platform, type DeviceEvent, type ProblemDevice, type RuntimeInfo } from "@patchpilot/api/customer";

/** Each problem the API names (update_device_status, migration 00035), in words, with the usual fix. */
export const problems: Record<string, { label: string; fix: string }> = {
  "download.network": { label: "No network", fix: "The device was offline or the connection dropped. It tries again on its next update check." },
  "download.storage": { label: "Storage full", fix: "The device had no room for the update. It tries again once space is freed." },
  "download.digest": {
    label: "File didn't match its signature",
    fix: "A downloaded file differed from the signed manifest, so it was thrown away. A proxy or broken network can cause this; if many devices report it, contact support.",
  },
  "download.parse": { label: "Damaged file", fix: "The manifest or a file couldn't be read. If many devices report it, contact support." },
  "download.url": { label: "Download link expired", fix: "The link timed out before the download finished. The next update check gets a fresh one." },
  "rollback.unhealthy": {
    label: "Crashed before confirming",
    fix: "The app didn't call markHealthy within the stability window after starting the update, so the device went back. Check the update for crashes at start.",
  },
  "rollback.files_changed": { label: "Files changed on the device", fix: "The stored update no longer matched what was verified, so the device went back to the last good bundle." },
  "stuck.not_started": { label: "Downloaded, never started", fix: "Downloaded over 7 days ago but never run. The app may not have restarted since; updates apply on the next cold start." },
  "stuck.unconfirmed": {
    label: "Started, never confirmed",
    fix: "First started over a day ago, neither confirmed nor rolled back. Make sure the app calls markHealthy once it's up.",
  },
};

/** The families the filter offers, in order. */
export const families = [
  { key: "download", label: "Download failed" },
  { key: "rollback", label: "Rolled back" },
  { key: "stuck", label: "Stuck" },
] as const;

/** A problem in words; problems this console doesn't know yet read as their code. */
export const problemLabel = (problem: string) => problems[problem]?.label ?? problem.replace(/[._]/g, " ");

/** Installations per family. */
export function familyTotals(counts: { problem: string; installations: number }[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const c of counts) {
    const f = c.problem.split(".")[0]!;
    out[f] = (out[f] ?? 0) + c.installations;
  }
  return out;
}

/** An installation ID shortened for a table, "a91f…c2e7"; short IDs stay whole. */
export const shortId = (id: string) => (id.length <= 12 ? id : `${id.slice(0, 4)}…${id.slice(-4)}`);

/** A runtime in words: its store versions and React Native version. */
export function runtimeLabel(runtimes: RuntimeInfo[], id: string): string {
  const rt = runtimes.find((r) => r.id === id);
  if (!rt) return "Unknown build";
  const versions = rt.versions.length ? rt.versions.slice(0, 2).join(", ") + (rt.versions.length > 2 ? "…" : "") : "No release";
  return `${versions} · RN ${rt.frameworkVersion}`;
}

export const platformName = (p: Platform) => (p === Platform.IOS ? "iOS" : "Android");

/** Platform with its OS version when the SDK reported one: "Android 14", "iOS 18.2". */
export const deviceLabel = (p: Platform, osVersion: string) => (osVersion ? `${platformName(p)} ${osVersion}` : platformName(p));

/** One CSV field, quoted when it needs to be; a leading =, +, - or @ is defused so a spreadsheet never runs it. */
function field(v: string): string {
  const safe = /^[=+\-@]/.test(v) ? `'${v}` : v;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** The affected installations as CSV, full IDs included, for a spreadsheet or support. */
export function problemsCsv(devices: ProblemDevice[], runtimes: RuntimeInfo[]): string {
  const iso = (t?: { seconds: bigint }) => (t ? new Date(Number(t.seconds) * 1000).toISOString() : "");
  const rows = [["installation_id", "platform", "os_version", "sdk_version", "build", "channel", "problem", "failed_downloads", "first_seen", "last_seen"]];
  for (const d of devices) {
    rows.push([d.installationId, platformName(d.platform), d.osVersion, d.sdkVersion, runtimeLabel(runtimes, d.runtimeId), d.channel, problemLabel(d.problem), String(d.tries), iso(d.firstSeen), iso(d.lastSeen)]);
  }
  return rows.map((r) => r.map(field).join(",")).join("\n") + "\n";
}

/** One device event in words, such as "Download of Update #4 failed: No network". */
export function eventLabel(e: DeviceEvent): string {
  const what = e.updateNumber ? `Update #${e.updateNumber}` : "the store build";
  const why = (family: string) => (e.error ? `: ${problemLabel(`${family}.${e.error}`)}` : "");
  switch (e.type) {
    case "session_start":
      return `Started the app on ${what}`;
    case "update_downloaded":
      return `Downloaded ${what}`;
    case "update_download_failed":
      return `Download of ${what} failed${why("download")}`;
    case "update_started":
      return `Ran ${what} for the first time`;
    case "update_healthy":
      return `Confirmed ${what}`;
    case "update_rolled_back":
      return `Rolled back ${what}${why("rollback")}`;
    default:
      return e.type.replace(/_/g, " ");
  }
}
