import type { Monitor, MonitorFields, MonitorFiring, MonitorTarget } from "@patchpilot/api/customer";

import { datasetOf, datasets, formatValue } from "../explore/explore-fields";

type Tone = "danger" | "warning" | "success" | "neutral" | "info";

/** What an issue monitor can fire on, as CreateMonitor names them (ADR-0048). */
export const triggers = [
  { value: "new", label: "A new issue opens" },
  { value: "regressed", label: "A resolved issue regresses" },
  { value: "escalating", label: "An issue starts escalating" },
  { value: "frequency", label: "An issue is seen many times" },
  { value: "users", label: "An issue reaches many installations" },
] as const;

/** The datasets a number monitor can watch; errors are sampled, so issue monitors count them. */
export const monitorDatasets = datasets.filter((d) => ["sessions", "spans", "logs", "metrics"].includes(d.id));

/** Windows a number monitor reads over, in minutes. */
export const windows = [5, 15, 30, 60, 360, 1440];

/** Quiet periods, in minutes. */
export const quietPeriods = [5, 10, 30, 60, 180, 720, 1440, 10080];

/** A number of minutes in words: 5 minutes, 1 hour, 7 days. */
export function minutesLabel(n: number): string {
  if (n % 1440 === 0) return n === 1440 ? "24 hours" : `${n / 1440} days`;
  if (n % 60 === 0) return n === 60 ? "1 hour" : `${n / 60} hours`;
  return `${n} minutes`;
}

/** A monitor's status in words with its badge tone; never colour alone. */
export function statusOf(m: Pick<Monitor, "level"> & { fields?: Pick<MonitorFields, "muted" | "kind"> }): { label: string; tone: Tone } {
  if (m.fields?.muted) return { label: "Muted", tone: "neutral" };
  if (m.level === "critical") return { label: "Critical", tone: "danger" };
  if (m.level === "warning") return { label: "Warning", tone: "warning" };
  return m.fields?.kind === "metric" ? { label: "OK", tone: "success" } : { label: "Active", tone: "success" };
}

/** The measure a number monitor reads, as Explore names it. */
export function measureLabel(dataset: string, measure: string): string {
  return datasetOf(dataset).measures.find((x) => x.value === measure)?.label ?? measure;
}

/** What a monitor watches, in one line: "Crash-free sessions below 98% over 1 hour". */
export function conditionText(f: MonitorFields): string {
  if (f.kind === "issue" && f.issue) {
    const i = f.issue;
    const when = i.triggers.map((t) => {
      if (t === "frequency") return `seen ${i.eventCount.toLocaleString("en-US")} times in ${minutesLabel(i.eventHours * 60)}`;
      if (t === "users") return `reaches ${i.userCount.toLocaleString("en-US")} installations in ${i.userDays === 1 ? "1 day" : `${i.userDays} days`}`;
      return { new: "a new issue opens", regressed: "an issue regresses", escalating: "an issue escalates" }[t] ?? t;
    });
    const only = [i.priorities.length ? `${i.priorities.join(" or ")} priority` : "", i.platform === "ios" ? "iOS" : i.platform === "android" ? "Android" : "", i.unhandledOnly ? "unhandled" : ""].filter(Boolean);
    const text = when.join(", or ");
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}${only.length ? ` · ${only.join(", ")}` : ""}`;
  }
  const m = f.metric;
  if (!m) return "";
  const text = `${measureLabel(m.dataset, m.measure)} ${m.above ? "above" : "below"} ${formatValue(m.measure, m.critical, m.dataset)} over ${minutesLabel(m.windowMinutes)}`;
  return m.query ? `${text} · ${m.query}` : text;
}

/** Who a monitor sends to, by name; targets no longer there are counted as gone. */
export function targetText(f: Pick<MonitorFields, "emailTo" | "webhookIds" | "slackIds" | "pauseDeployments">, t: { members: MonitorTarget[]; webhooks: MonitorTarget[]; slack: MonitorTarget[] } | undefined): string {
  const name = (ids: string[], list: MonitorTarget[] | undefined, what: string) => ids.map((id) => {
    const found = list?.find((x) => x.id === id)?.name;
    return found ? `${what} ${found}` : `${what} (removed)`;
  });
  const parts = [...name(f.slackIds, t?.slack, "Slack"), ...name(f.emailTo, t?.members, "Email"), ...name(f.webhookIds, t?.webhooks, "Webhook")];
  if (f.pauseDeployments) parts.push("pauses deployments");
  return parts.length ? parts.join(", ") : "No one";
}

const reasons: Record<string, string> = {
  new: "New issue",
  regressed: "Regressed",
  escalating: "Escalating",
  frequency: "Seen often",
  users: "Many installations",
};

/** A firing's level as a badge. */
export function firingLevel(f: Pick<MonitorFiring, "level">): { label: string; tone: Tone } {
  if (f.level === "critical") return { label: "Critical", tone: "danger" };
  if (f.level === "warning") return { label: "Warning", tone: "warning" };
  if (f.level === "resolved") return { label: "Resolved", tone: "success" };
  return { label: "Fired", tone: "info" };
}

/** What a firing was about: the issue and why, or the value read. */
export function firingWhat(f: MonitorFiring, measure?: string, dataset?: string): string {
  if (f.monitorKind === "issue") return `${reasons[f.reason] ?? f.reason}: #${f.issueNumber} ${f.issueType}`;
  return f.value === undefined ? "" : measure ? formatValue(measure, f.value, dataset) : String(Math.round(f.value * 100) / 100);
}

/** What a firing sent or paused, in words. */
export function firingSent(f: Pick<MonitorFiring, "sent" | "quiet" | "paused">): string {
  const parts = [f.quiet ? "Held by the quiet period" : f.sent === 0 ? "No one to send to" : `Sent to ${f.sent}`];
  for (const p of f.paused) parts.push(`paused ${p.updateNumber ? `Update #${p.updateNumber}` : "a data deployment"} on ${p.channel}`);
  return parts.join(", ");
}

/** The editor's state: numbers as the inputs hold them. */
export type MonitorDraft = {
  name: string;
  kind: "issue" | "metric";
  triggers: string[];
  eventCount: string;
  eventHours: string;
  userCount: string;
  userDays: string;
  priorities: string[];
  platform: string;
  unhandledOnly: boolean;
  dataset: string;
  measure: string;
  query: string;
  windowMinutes: number;
  above: boolean;
  critical: string;
  warning: string;
  resolve: string;
  minRows: string;
  emailTo: string[];
  webhookIds: string[];
  slackIds: string[];
  pauseDeployments: boolean;
  quietMinutes: number;
  muted: boolean;
};

/** The editor's state for a monitor, or a new issue monitor. */
export function draftOf(m?: Monitor): MonitorDraft {
  const f = m?.fields;
  const i = f?.issue;
  const x = f?.metric;
  const num = (n: number | undefined) => (n === undefined || n === 0 ? "" : String(n));
  return {
    name: f?.name ?? "",
    kind: f?.kind === "metric" ? "metric" : "issue",
    triggers: i?.triggers ?? ["new"],
    eventCount: num(i?.eventCount) || "100",
    eventHours: num(i?.eventHours) || "1",
    userCount: num(i?.userCount) || "50",
    userDays: num(i?.userDays) || "1",
    priorities: i?.priorities ?? [],
    platform: i?.platform ?? "",
    unhandledOnly: i?.unhandledOnly ?? false,
    dataset: x?.dataset ?? "sessions",
    measure: x?.measure ?? "crash_free",
    query: x?.query ?? "",
    windowMinutes: x?.windowMinutes ?? 60,
    above: x?.above ?? false,
    critical: x ? String(x.critical) : "98",
    warning: x?.warning === undefined ? "" : String(x.warning),
    resolve: x?.resolve === undefined ? "" : String(x.resolve),
    minRows: num(x?.minRows) || "1",
    emailTo: f?.emailTo ?? [],
    webhookIds: f?.webhookIds ?? [],
    slackIds: f?.slackIds ?? [],
    pauseDeployments: f?.pauseDeployments ?? false,
    quietMinutes: f?.quietMinutes || 30,
    muted: f?.muted ?? false,
  };
}

/** The draft as CreateMonitor and UpdateMonitor take it; the API checks every rule again. */
export function fieldsOf(d: MonitorDraft) {
  const n = (s: string) => Number(s.trim() || 0);
  const opt = (s: string) => (s.trim() === "" ? undefined : Number(s));
  const base = { name: d.name.trim(), kind: d.kind, emailTo: d.emailTo, webhookIds: d.webhookIds, slackIds: d.slackIds, quietMinutes: d.quietMinutes, muted: d.muted };
  if (d.kind === "issue") {
    const has = (t: string) => d.triggers.includes(t);
    return {
      ...base,
      pauseDeployments: false,
      issue: {
        triggers: d.triggers,
        eventCount: has("frequency") ? n(d.eventCount) : 0,
        eventHours: has("frequency") ? n(d.eventHours) : 0,
        userCount: has("users") ? n(d.userCount) : 0,
        userDays: has("users") ? n(d.userDays) : 0,
        priorities: d.priorities,
        platform: d.platform,
        unhandledOnly: d.unhandledOnly,
      },
    };
  }
  return {
    ...base,
    pauseDeployments: d.pauseDeployments,
    metric: { dataset: d.dataset, measure: d.measure, query: d.query.trim(), windowMinutes: d.windowMinutes, above: d.above, critical: n(d.critical), warning: opt(d.warning), resolve: opt(d.resolve), minRows: n(d.minRows) },
  };
}

/** Why the draft can't be saved yet, or "" when it can; the API has the final word. */
export function draftProblem(d: MonitorDraft): string {
  const whole = (s: string, lo: number, hi: number) => /^\d+$/.test(s.trim()) && Number(s) >= lo && Number(s) <= hi;
  if (!d.name.trim()) return "Give the monitor a name.";
  if (d.kind === "issue") {
    if (d.triggers.length === 0) return "Choose at least one trigger.";
    if (d.triggers.includes("frequency") && !(whole(d.eventCount, 1, 1_000_000) && whole(d.eventHours, 1, 168))) return "Seen N times is 1 to 1,000,000 times in 1 to 168 hours.";
    if (d.triggers.includes("users") && !(whole(d.userCount, 1, 1_000_000) && whole(d.userDays, 1, 30))) return "Many installations is 1 to 1,000,000 in 1 to 30 days.";
    return "";
  }
  const num = (s: string) => s.trim() !== "" && Number.isFinite(Number(s));
  if (!num(d.critical)) return "Set the critical level.";
  if (d.warning.trim() && !num(d.warning)) return "The warning level is a number.";
  if (d.resolve.trim() && !num(d.resolve)) return "The resolve level is a number.";
  if (!whole(d.minRows, 1, 1_000_000)) return "The minimum sample is 1 to 1,000,000.";
  return "";
}
