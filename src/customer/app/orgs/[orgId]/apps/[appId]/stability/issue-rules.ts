import type { Issue, IssueActivityEntry, StackFrame, TimelineEntry } from "@patchpilot/api/customer";
import { lastDays, type Day } from "@patchpilot/ui/charts";

export type IssueState = "unresolved" | "resolved" | "ignored";

type Tone = "warning" | "success" | "neutral" | "info" | "danger";

/** An issue state in words, with its badge tone: open work is amber, resolved green, ignored grey. */
export function stateLabel(state: string): { label: string; tone: Tone } {
  if (state === "resolved") return { label: "Resolved", tone: "success" };
  if (state === "ignored") return { label: "Ignored", tone: "neutral" };
  return { label: "Unresolved", tone: "warning" };
}

/** The periods the Issues list and the issue page count over, in days. */
export const periods = [7, 14, 30, 90] as const;

/** The state changes offered for a selection, as SetIssueState takes them. */
export const stateActions: { state: IssueState; label: string }[] = [
  { state: "resolved", label: "Resolve" },
  { state: "ignored", label: "Ignore" },
  { state: "unresolved", label: "Reopen" },
];

/** State changes with a condition, as SetIssueState takes them, offered beside the plain ones. */
export const conditionalActions: { label: string; state: IssueState; options: { nextRelease?: boolean; ignoreHours?: number; ignoreEvents?: number; ignoreUntilEscalating?: boolean } }[] = [
  { label: "Resolve in the next release", state: "resolved", options: { nextRelease: true } },
  { label: "Ignore for an hour", state: "ignored", options: { ignoreHours: 1 } },
  { label: "Ignore for a day", state: "ignored", options: { ignoreHours: 24 } },
  { label: "Ignore for a week", state: "ignored", options: { ignoreHours: 168 } },
  { label: "Ignore for 10 more events", state: "ignored", options: { ignoreEvents: 10 } },
  { label: "Ignore for 100 more events", state: "ignored", options: { ignoreEvents: 100 } },
  { label: "Ignore until it escalates", state: "ignored", options: { ignoreUntilEscalating: true } },
];

/** Why an ignored or resolved issue will come back, in words; null when nothing will bring it back but a new event (or nothing at all). */
export function conditionLabel(
  i: Pick<Issue, "state" | "resolvedVersion" | "ignoreEventsLeft" | "ignoreUntilEscalating">,
  until?: string,
): string | null {
  if (i.state === "resolved" && i.resolvedVersion) return `Resolved in the next release: comes back only on a version newer than ${i.resolvedVersion}`;
  if (i.state !== "ignored") return null;
  const why = [until ? `after ${until}` : "", i.ignoreEventsLeft > 0 ? `after ${countLabel(i.ignoreEventsLeft, "more event", "more events")}` : "", i.ignoreUntilEscalating ? "when it escalates" : ""].filter(Boolean);
  return why.length ? `Ignored: comes back ${why.join(" or ")}` : null;
}

/** "android" and "ios" in words. */
export function platformName(platform: string): string {
  return platform === "ios" ? "iOS" : platform === "android" ? "Android" : platform;
}

/** The priorities an issue can have, highest first, as SetIssuePriority takes them. */
export const priorities = [
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
] as const;

/** An issue priority in words, with its badge tone. */
export function priorityLabel(priority: string): { label: string; tone: Tone } {
  if (priority === "low") return { label: "Low", tone: "neutral" };
  if (priority === "medium") return { label: "Medium", tone: "info" };
  return { label: "High", tone: "warning" };
}

/** What an open issue did lately, as a badge: new, escalating or regressed. Ongoing and closed issues get none. */
export function substatusLabel(issue: Pick<Issue, "substatus" | "state">): { label: string; tone: Tone } | null {
  if (issue.state !== "unresolved") return null;
  if (issue.substatus === "escalating") return { label: "Escalating", tone: "danger" };
  if (issue.substatus === "regressed") return { label: "Regressed", tone: "danger" };
  if (issue.substatus === "new") return { label: "New", tone: "info" };
  return null;
}

/** Issue.daily (oldest first, one per UTC day ending today) against its days, for the charts. */
export function dailyPoints(daily: bigint[], today = new Date()): { day: Day; value: number }[] {
  const days = lastDays(daily.length, today);
  return daily.map((v, i) => ({ day: days[i]!, value: Number(v) }));
}

/** A count in words, e.g. "1 event", "1,204 events". */
export function countLabel(n: bigint | number, one: string, many: string): string {
  const v = Number(n);
  return `${v.toLocaleString("en-US")} ${v === 1 ? one : many}`;
}

/** Where a frame points, e.g. "src/cart.ts:42:7", or its address when it has no file. */
export function frameLocation(f: Pick<StackFrame, "file" | "line" | "column" | "address" | "module">): string {
  if (!f.file) return [f.module, f.address].filter(Boolean).join(" ");
  return [f.file, f.line > 0n ? String(f.line) : "", f.column > 0n ? String(f.column) : ""].filter(Boolean).join(":");
}

/** A frame list split into runs, so consecutive library frames can collapse together. */
export function frameRuns(frames: StackFrame[]): { inApp: boolean; frames: StackFrame[] }[] {
  const runs: { inApp: boolean; frames: StackFrame[] }[] = [];
  for (const f of frames) {
    const last = runs[runs.length - 1];
    if (last && last.inApp === f.inApp) last.frames.push(f);
    else runs.push({ inApp: f.inApp, frames: [f] });
  }
  return runs;
}

/** An installation short ID as the API writes it: 16 lowercase hexadecimal characters. */
export function isShortId(value: string): boolean {
  return /^[0-9a-f]{16}$/.test(value);
}

/**
 * What the Sessions and devices search sends: a short ID prefix (8 to 16 hexadecimal characters) for everyone, a
 * 32-character user ID hash only for roles that see them. The API checks the same and audits hash lookups.
 */
export function installationQuery(raw: string, sensitive: boolean): { query: string } | { error: string } {
  const value = raw.trim().toLowerCase();
  if (/^[0-9a-f]{8,16}$/.test(value)) return { query: value };
  if (/^[0-9a-f]{32}$/.test(value)) {
    return sensitive ? { query: value } : { error: "Only owners, admins and developers can search by user ID hash." };
  }
  return { error: sensitive ? "Enter 8 to 16 characters of a short ID, or a 32-character user ID hash." : "Enter 8 to 16 characters of a short ID." };
}

/** Timeline entries (newest first) grouped by session, keeping their order; entries without a session group alone. */
export function bySession(entries: TimelineEntry[]): { sessionId: string; entries: TimelineEntry[] }[] {
  const groups: { sessionId: string; entries: TimelineEntry[] }[] = [];
  for (const e of entries) {
    const last = groups[groups.length - 1];
    if (last && last.sessionId === e.sessionId) last.entries.push(e);
    else groups.push({ sessionId: e.sessionId, entries: [e] });
  }
  return groups;
}

/** One change of an issue's activity in words: who did what. */
export function activityLine(e: Pick<IssueActivityEntry, "kind" | "value" | "valueName" | "actorName" | "actorId">): string {
  if (e.kind === "assignee" && !e.actorId) return `Ownership rules assigned it to ${e.valueName || "a former member"}`;
  const who = e.actorName || "A former member";
  switch (e.kind) {
    case "state":
      return e.value === "resolved" ? `${who} resolved the issue` : e.value === "ignored" ? `${who} ignored the issue` : `${who} reopened the issue`;
    case "priority":
      return `${who} set the priority to ${priorityLabel(e.value).label.toLowerCase()}`;
    case "assignee":
      return e.value ? `${who} assigned it to ${e.valueName || "a former member"}` : `${who} unassigned it`;
    case "merge":
      return `${who} merged ${e.value} into this issue`;
    case "reviewed":
      return `${who} marked it reviewed`;
    case "link":
      return e.value === "removed" ? `${who} removed a tracker link` : `${who} linked a tracker issue`;
    default:
      return who;
  }
}

/** A tag breakdown key in words; custom tags keep their own name. */
export function tagKeyLabel(key: string): string {
  const known: Record<string, string> = {
    app_version: "App version",
    app_build: "Build",
    os_version: "OS version",
    device: "Device",
    channel: "Channel",
    platform: "Platform",
    device_class: "Device class",
    country: "Country",
    level: "Level",
  };
  return known[key] ?? (key.startsWith("tag:") ? key.slice(4) : key);
}
