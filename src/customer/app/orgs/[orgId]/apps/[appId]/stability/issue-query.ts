import type { IssueFilter } from "@patchpilot/api/customer";

/** One term of an Issues query as typed: `key:value`, free text, either with `!` in front. */
export type QueryToken = { raw: string; key: string; value: string; not: boolean };

const keyPattern = /^[a-z][a-z0-9_.-]{0,63}$/;

/**
 * Splits an Issues query into its terms the way the API does (ADR-0043): spaces end a term outside quotes, a key is
 * what comes before the first colon when it looks like one. An unclosed quote keeps the rest as one term.
 */
export function queryTokens(query: string): QueryToken[] {
  const out: QueryToken[] = [];
  let i = 0;
  while (i < query.length) {
    if (/\s/.test(query[i]!)) {
      i++;
      continue;
    }
    const start = i;
    let inQuote = false;
    while (i < query.length && (inQuote || !/\s/.test(query[i]!))) {
      if (query[i] === "\\" && inQuote) i++;
      else if (query[i] === '"') inQuote = !inQuote;
      i++;
    }
    const raw = query.slice(start, i);
    const not = raw.startsWith("!");
    const body = not ? raw.slice(1) : raw;
    const colon = body.indexOf(":");
    const key = colon > 0 && keyPattern.test(body.slice(0, colon)) ? body.slice(0, colon) : "";
    const value = unquote(key ? body.slice(colon + 1) : body);
    out.push({ raw, key, value, not });
  }
  return out;
}

function unquote(v: string): string {
  return v.startsWith('"') ? v.slice(1, v.endsWith('"') && v.length > 1 ? -1 : undefined).replace(/\\(["\\])/g, "$1") : v;
}

/** A value as a query writes it: quoted when it has a space or a quote. */
export function quoteValue(v: string): string {
  return /[\s"]/.test(v) ? `"${v.replace(/(["\\])/g, "\\$1")}"` : v;
}

/** The query with one more term at the end. */
export function addTerm(query: string, term: string): string {
  return [query.trim(), term.trim()].filter(Boolean).join(" ");
}

/** The query without its term at index. */
export function removeTerm(query: string, index: number): string {
  return queryTokens(query)
    .filter((_, i) => i !== index)
    .map((t) => t.raw)
    .join(" ");
}

/** A key the search box offers, with what it filters and the values it knows without asking the API. */
export type QueryKey = { key: string; label: string; values?: { value: string; label: string }[]; fromEvents?: boolean };

/** The keys the Issues query takes, in the order the search box offers them. Any other key is a custom tag. */
export const queryKeys: QueryKey[] = [
  {
    key: "is",
    label: "State, review or what it did lately",
    values: [
      { value: "unresolved", label: "Unresolved" },
      { value: "resolved", label: "Resolved" },
      { value: "ignored", label: "Ignored" },
      { value: "for_review", label: "For review" },
      { value: "reviewed", label: "Reviewed" },
      { value: "new", label: "New this week" },
      { value: "regressed", label: "Regressed this week" },
      { value: "escalating", label: "Escalating" },
      { value: "ongoing", label: "Ongoing" },
      { value: "unhandled", label: "Unhandled" },
      { value: "handled", label: "Handled" },
      { value: "bookmarked", label: "Bookmarked by me" },
      { value: "assigned", label: "Assigned to someone" },
      { value: "unassigned", label: "Assigned to nobody" },
    ],
  },
  { key: "assigned", label: "Who it is assigned to: me, none or an email", values: [{ value: "me", label: "Me" }, { value: "none", label: "Nobody" }] },
  { key: "priority", label: "High, medium or low", values: [{ value: "high", label: "High" }, { value: "medium", label: "Medium" }, { value: "low", label: "Low" }] },
  { key: "level", label: "Fatal (unhandled) or error (handled)", values: [{ value: "fatal", label: "Fatal" }, { value: "error", label: "Error" }] },
  { key: "platform", label: "Android or iOS", values: [{ value: "android", label: "Android" }, { value: "ios", label: "iOS" }] },
  { key: "release", label: "App version of an event", fromEvents: true },
  { key: "build", label: "App build of an event", fromEvents: true },
  { key: "channel", label: "Release channel of an event", fromEvents: true },
  { key: "device", label: "Device model of an event", fromEvents: true },
  { key: "os", label: "OS version of an event", fromEvents: true },
  { key: "type", label: "Error type contains" },
  { key: "message", label: "Message contains" },
  { key: "culprit", label: "Culprit contains" },
];

/** A ready-made view of the Issues list: a query and a sort. */
export type IssueView = { id: string; name: string; query: string; sort: string };

/** The views every member sees as the first tabs, in Sentry's order with PatchPilot's words. */
export const defaultViews: IssueView[] = [
  { id: "prioritized", name: "Prioritized", query: "is:unresolved !priority:low", sort: "priority" },
  { id: "for-review", name: "For review", query: "is:unresolved is:for_review", sort: "last_seen" },
  { id: "regressed", name: "Regressed", query: "is:unresolved is:regressed", sort: "last_seen" },
  { id: "escalating", name: "Escalating", query: "is:unresolved is:escalating", sort: "last_seen" },
  { id: "ignored", name: "Ignored", query: "is:ignored", sort: "last_seen" },
  { id: "resolved", name: "Resolved", query: "is:resolved", sort: "last_seen" },
];

/** A saved search from before the query language as one query, so it opens the same issues. */
export function filterAsQuery(f: Pick<IssueFilter, "query" | "state" | "priority" | "substatus" | "assignee" | "platform" | "appVersion" | "search" | "bookmarkedOnly">): string {
  const terms = [
    f.state ? `is:${f.state}` : "",
    f.substatus ? `is:${f.substatus}` : "",
    f.priority ? `priority:${f.priority}` : "",
    f.assignee ? `assigned:${f.assignee}` : "",
    f.platform ? `platform:${f.platform}` : "",
    f.appVersion ? `release:${quoteValue(f.appVersion)}` : "",
    f.bookmarkedOnly ? "is:bookmarked" : "",
    f.query,
    f.search.trim(),
  ];
  return terms.filter(Boolean).join(" ");
}
