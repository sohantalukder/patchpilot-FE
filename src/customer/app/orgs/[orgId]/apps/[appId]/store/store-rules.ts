import { Platform, type StoreAction, type StoreActionInput, type StoreRelease } from "@patchpilot/api/customer";

import { percentLabel } from "../deployment-rules";

/*
 * How the Store page words what the API sends (ADR-0031). The API decides what is allowed; these only label it and
 * offer the actions that fit a release.
 */

export type Tone = "info" | "success" | "warning" | "neutral" | "danger";
type Label = { label: string; tone: Tone };

const connection: Record<string, Label> = {
  none: { label: "Not connected", tone: "neutral" },
  unchecked: { label: "Checking", tone: "info" },
  ok: { label: "Connected", tone: "success" },
  failing: { label: "Failing", tone: "danger" },
};

/** A store connection's status: none, unchecked, ok or failing. */
export function connectionStatus(status: string): Label {
  return connection[status] ?? { label: "Unknown", tone: "neutral" };
}

const release: Record<string, Label> = {
  processing: { label: "Processing", tone: "info" },
  ready: { label: "Ready", tone: "neutral" },
  failed: { label: "Failed", tone: "danger" },
  draft: { label: "Draft", tone: "neutral" },
  in_progress: { label: "Rolling out", tone: "info" },
  halted: { label: "Paused", tone: "warning" },
  completed: { label: "Completed", tone: "success" },
  submitted: { label: "In review", tone: "info" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  superseded: { label: "Superseded", tone: "neutral" },
};

/** A store release's status. */
export function releaseStatus(status: string): Label {
  return release[status] ?? { label: humanize(status) || "Unknown", tone: "neutral" };
}

const action: Record<string, Label> = {
  awaiting_approval: { label: "Waiting for approval", tone: "warning" },
  approved: { label: "Approved", tone: "info" },
  rejected: { label: "Rejected", tone: "danger" },
  executing: { label: "Running", tone: "info" },
  succeeded: { label: "Done", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  expired: { label: "Expired", tone: "neutral" },
};

/** A store action request's state. */
export function actionState(state: string): Label {
  return action[state] ?? { label: humanize(state) || "Unknown", tone: "neutral" };
}

const tracks: Record<string, string> = {
  production: "Production",
  internal: "Internal testing",
  alpha: "Closed testing",
  beta: "Open testing",
  testflight: "TestFlight",
  app_store: "App Store",
};

/** A Play track or iOS stage by its Console name; custom Play tracks keep theirs. */
export function trackLabel(track: string): string {
  return tracks[track] ?? track;
}

/** The store a platform releases to. */
export function storeName(platform: Platform): string {
  return platform === Platform.IOS ? "App Store Connect" : "Google Play";
}

/** A Play share (0 < f < 1) as a percentage, e.g. 0.105 → "10.5%". */
export function fractionLabel(fraction: number): string {
  return percentLabel(Math.round(fraction * 10000));
}

/** How far a release reaches: Play's staged share, Apple's phased release day, or nothing to say. */
export function reachLabel(r: Pick<StoreRelease, "rolloutFraction" | "phasedState" | "phasedDay" | "status">): string {
  if (r.rolloutFraction > 0) return fractionLabel(r.rolloutFraction);
  if (r.phasedState === "complete") return "Phased release complete";
  if (r.phasedState === "inactive") return "Phased release not started";
  if (r.phasedState) return `Day ${r.phasedDay || 1} of 7${r.phasedState === "paused" ? ", paused" : ""}`;
  if (r.status === "completed") return "100%";
  return "";
}

/** Apple's review state, e.g. WAITING_FOR_REVIEW → "Waiting for review". */
export function reviewLabel(state: string): string {
  return humanize(state);
}

const sources: Record<string, string> = { cli: "CLI", sync: "Store sync", worker: "PatchPilot" };

/** Who recorded a release row. */
export function sourceLabel(source: string): string {
  return sources[source] ?? source;
}

function humanize(s: string): string {
  const t = s.replace(/_/g, " ").toLowerCase().trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** An Android build ("100+101") as its version codes; empty when it isn't one. */
export function versionCodes(build: string): bigint[] {
  const parts = build.split("+");
  return parts.every((p) => /^\d{1,10}$/.test(p)) ? parts.map((p) => BigInt(p)) : [];
}

export type StoreOp = "promote" | "rollout" | "halt" | "resume" | "complete" | "submit";

/** The actions that fit a release, in the order the page offers them. */
export function opsFor(r: Pick<StoreRelease, "platform" | "track" | "status" | "rolloutFraction" | "phasedState" | "build">): StoreOp[] {
  if (r.platform === Platform.ANDROID) {
    if (versionCodes(r.build).length === 0) return [];
    const staged = r.rolloutFraction > 0;
    const ops: StoreOp[] = [];
    if (r.status === "in_progress" && staged) ops.push("rollout", "halt", "complete");
    if (r.status === "halted") ops.push("resume", "complete");
    if (r.track !== "production" && ["ready", "draft", "in_progress", "completed"].includes(r.status)) ops.push("promote");
    return ops;
  }
  if (r.track === "testflight" && r.status === "ready") return ["submit"];
  if (r.track === "app_store" && r.phasedState === "active") return ["halt", "complete"];
  if (r.track === "app_store" && r.phasedState === "paused") return ["resume", "complete"];
  return [];
}

/** The button label for an op on a platform. */
export function opLabel(op: StoreOp, platform: Platform): string {
  const ios = platform === Platform.IOS;
  switch (op) {
    case "promote":
      return "Promote to production";
    case "rollout":
      return "Change rollout";
    case "halt":
      return "Pause";
    case "resume":
      return "Resume";
    case "complete":
      return ios ? "Release to everyone" : "Complete rollout";
    case "submit":
      return "Submit for review";
  }
}

/** One sentence naming what an action does, for the approval list and the confirm dialog. */
export function describeAction(a: Pick<StoreActionInput, "platform" | "op" | "track" | "versionCodes" | "userFraction" | "hasInAppUpdatePriority" | "inAppUpdatePriority" | "appVersion" | "build" | "phased">): string {
  if (a.platform === Platform.IOS) {
    const v = a.appVersion;
    switch (a.op) {
      case "submit":
        return `Submit ${v} (build ${a.build}) for App Store review${a.phased ? " with a 7-day phased release" : ""}`;
      case "halt":
        return `Pause the phased release of ${v}`;
      case "resume":
        return `Resume the phased release of ${v}`;
      case "complete":
        return `Release ${v} to everyone now, ending its phased release`;
    }
    return `${humanize(a.op)} ${v}`;
  }
  const build = `build ${a.versionCodes.join("+")}${a.appVersion ? ` (${a.appVersion})` : ""}`;
  const track = trackLabel(a.track);
  const share = a.userFraction > 0 ? fractionLabel(a.userFraction) : "";
  switch (a.op) {
    case "promote": {
      const priority = a.hasInAppUpdatePriority ? `, in-app update priority ${a.inAppUpdatePriority}` : "";
      return `Promote ${build} to ${track}, ${share ? `rolling out to ${share}` : "for everyone"}${priority}`;
    }
    case "rollout":
      return `Roll out ${build} on ${track} to ${share}`;
    case "halt":
      return `Pause the rollout of ${build} on ${track}`;
    case "resume":
      return `Resume the rollout of ${build} on ${track} at ${share}`;
    case "complete":
      return `Release ${build} on ${track} to everyone`;
  }
  return `${humanize(a.op)} ${build} on ${track}`;
}

const canonicalLabels: Record<string, string> = {
  platform: "Platform",
  op: "Change",
  track: "Track",
  versionCodes: "Version codes",
  userFraction: "Rollout",
  inAppUpdatePriority: "In-app update priority",
  appVersion: "Version",
  build: "Build",
  phased: "Phased release",
  requestedAt: "Requested at",
};

/**
 * The canonical request the digest covers, as label and value rows. IDs (organization, app, requester) and the
 * format version stay out: they mean nothing on screen, and the digest below still covers them.
 */
export function canonicalRows(json: string): { label: string; value: string }[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return [];
  }
  if (!parsed || typeof parsed !== "object") return [];
  const rows: { label: string; value: string }[] = [];
  for (const [key, label] of Object.entries(canonicalLabels)) {
    const v = (parsed as Record<string, unknown>)[key];
    if (v === undefined || v === null || v === "") continue;
    let value: string;
    if (key === "userFraction" && typeof v === "number") value = fractionLabel(v);
    else if (key === "platform") value = v === "ios" ? "iOS" : v === "android" ? "Android" : String(v);
    else if (key === "track" && typeof v === "string") value = trackLabel(v);
    else if (key === "phased") value = v ? "Yes" : "No";
    else if (Array.isArray(v)) value = v.join(", ");
    else value = String(v);
    rows.push({ label, value });
  }
  return rows;
}

/** The start of a digest, enough to compare with what the CLI printed. */
export function shortDigest(digest: string): string {
  return digest.length > 16 ? `${digest.slice(0, 16)}…` : digest;
}

/** Who asked for a request. The API names no person, only whether it was you or an API token. */
export function requesterLabel(a: Pick<StoreAction, "requestedByMe" | "requestedByToken">): string {
  if (a.requestedByMe) return a.requestedByToken ? "You, from the CLI" : "You";
  return a.requestedByToken ? "Another member, from the CLI" : "Another member";
}

/**
 * Per platform, the release the overview leads with: the newest live production one (Play's production track or
 * the App Store), else the newest of any track. Superseded rows are history. Releases come newest first.
 */
export function summaryReleases(releases: StoreRelease[]): StoreRelease[] {
  const live = releases.filter((r) => r.status !== "superseded");
  const platforms = [...new Set(live.map((r) => r.platform))].sort();
  return platforms.map((p) => {
    const mine = live.filter((r) => r.platform === p);
    return mine.find((r) => r.track === "production" || r.track === "app_store") ?? mine[0]!;
  });
}
