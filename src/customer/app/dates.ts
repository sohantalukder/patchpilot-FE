import { timestampDate, type Timestamp } from "@bufbuild/protobuf/wkt";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

/** A protobuf timestamp as a <time>-ready pair, or undefined when unset. */
export function formatTimestamp(ts: Timestamp | undefined) {
  if (!ts) return undefined;
  const date = timestampDate(ts);
  return { iso: date.toISOString(), text: dateFormat.format(date) };
}

const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

/** A protobuf timestamp with its time of day, for "updated at" lines; undefined when unset. */
export function formatDateTime(ts: Timestamp | undefined) {
  if (!ts) return undefined;
  const date = timestampDate(ts);
  return { iso: date.toISOString(), text: dateTimeFormat.format(date) };
}

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const units: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
];

/** A protobuf timestamp relative to now, e.g. "3 hours ago" or "in 6 days", with its ISO form; undefined when unset. */
export function formatRelative(ts: Timestamp | undefined, now = Date.now()) {
  if (!ts) return undefined;
  const date = timestampDate(ts);
  const diff = date.getTime() - now;
  const [unit, ms] = units.find(([, ms]) => Math.abs(diff) >= ms) ?? ["minute", 60_000];
  return { iso: date.toISOString(), text: relative.format(Math.round(diff / ms), unit), full: dateTimeFormat.format(date) };
}
