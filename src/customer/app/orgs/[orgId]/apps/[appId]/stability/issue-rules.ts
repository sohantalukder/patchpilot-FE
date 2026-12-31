import type { Issue, StackFrame, TimelineEntry } from "@patchpilot/api/customer";
import { lastDays, type Day } from "@patchpilot/ui/charts";

export type IssueState = "unresolved" | "resolved" | "ignored";

type Tone = "warning" | "success" | "neutral";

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

/** "android" and "ios" in words. */
export function platformName(platform: string): string {
  return platform === "ios" ? "iOS" : platform === "android" ? "Android" : platform;
}

/** A resolved issue came back and nobody has resolved it again. */
export function isRegressed(issue: Pick<Issue, "regressedTime" | "state">): boolean {
  return issue.regressedTime !== undefined && issue.state === "unresolved";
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
  if (!f.file) return f.address || f.module;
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
