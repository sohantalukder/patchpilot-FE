import type { QueryKey } from "../issue-query";
import { logKeys } from "../log-rows";

type Option = { value: string; label: string };

/** One Explore query as the page keeps it and the API takes it (ExploreSpec). */
export type ExploreState = { dataset: string; measure: string; groupBy: string; query: string; days: number };

/** What Explore offers for one dataset (ADR-0046); the API checks the same lists. */
export type ExploreDataset = {
  id: string;
  label: string;
  /** What one row is, for counts: "errors", "log lines". */
  rows: string;
  measures: Option[];
  groups: Option[];
  keys: QueryKey[];
  /** A group for a custom key ("tag:" or "attr:") the person types, or "" when the dataset has none. */
  open: string;
  maxDays: number;
};

const place: Option[] = [
  { value: "release", label: "Release" },
  { value: "build", label: "Build" },
  { value: "channel", label: "Channel" },
  { value: "platform", label: "Platform" },
];
const device: Option[] = [
  { value: "device", label: "Device" },
  { value: "os", label: "OS version" },
];
const placeKeys: QueryKey[] = [
  { key: "release", label: "App version" },
  { key: "build", label: "App build" },
  { key: "channel", label: "Release channel" },
  { key: "platform", label: "Android or iOS", values: [{ value: "android", label: "Android" }, { value: "ios", label: "iOS" }] },
];
const deviceKeys: QueryKey[] = [
  { key: "device", label: "Device model" },
  { key: "os", label: "OS version" },
];
const basic: Option[] = [
  { value: "count", label: "Count" },
  { value: "installations", label: "Installations" },
];

export const datasets: ExploreDataset[] = [
  {
    id: "errors",
    label: "Errors",
    rows: "errors",
    measures: basic,
    groups: [{ value: "type", label: "Error type" }, { value: "issue", label: "Issue" }, { value: "level", label: "Level" }, ...place, ...device],
    keys: [
      { key: "type", label: "Error type" },
      { key: "level", label: "Fatal or error", values: [{ value: "fatal", label: "Fatal" }, { value: "error", label: "Error" }] },
      { key: "issue", label: "Issue number" },
      ...placeKeys,
      ...deviceKeys,
    ],
    open: "tag:",
    maxDays: 90,
  },
  {
    id: "logs",
    label: "Logs",
    rows: "log lines",
    measures: basic,
    groups: [{ value: "severity", label: "Severity" }, { value: "logger", label: "Logger" }, { value: "screen", label: "Screen" }, ...place, ...device],
    keys: logKeys,
    open: "attr:",
    maxDays: 90,
  },
  {
    id: "spans",
    label: "Spans",
    rows: "spans",
    measures: [
      ...basic,
      { value: "avg", label: "Average duration" },
      { value: "p50", label: "p50 duration" },
      { value: "p95", label: "p95 duration" },
      { value: "max", label: "Longest duration" },
    ],
    groups: [
      { value: "description", label: "Description" },
      { value: "op", label: "Op" },
      { value: "status", label: "Status" },
      { value: "screen", label: "Screen" },
      { value: "http.host", label: "HTTP host" },
      { value: "http.method", label: "HTTP method" },
      { value: "http.status_code", label: "HTTP status" },
      ...place,
      ...device,
    ],
    keys: [
      { key: "op", label: "What it timed", values: ["ui.load", "ui.action", "http.client", "app.start.cold", "app.start.warm", "custom"].map((v) => ({ value: v, label: v })) },
      { key: "status", label: "Span status", values: ["ok", "error", "cancelled", "deadline_exceeded"].map((v) => ({ value: v, label: v })) },
      { key: "screen", label: "Screen" },
      { key: "http.host", label: "HTTP host" },
      { key: "http.method", label: "HTTP method" },
      { key: "http.status_code", label: "HTTP status code" },
      ...placeKeys,
      ...deviceKeys,
    ],
    open: "",
    maxDays: 90,
  },
  {
    id: "metrics",
    label: "Metrics",
    rows: "metric values",
    measures: [
      ...basic,
      { value: "sum", label: "Sum" },
      { value: "avg", label: "Average" },
      { value: "min", label: "Lowest" },
      { value: "max", label: "Highest" },
      { value: "p50", label: "p50" },
      { value: "p95", label: "p95" },
      { value: "last", label: "Last value" },
    ],
    groups: [{ value: "name", label: "Metric" }, { value: "type", label: "Type" }, { value: "unit", label: "Unit" }, ...place, ...device],
    keys: [
      { key: "name", label: "Metric name" },
      { key: "type", label: "Metric type", values: ["counter", "distribution", "gauge"].map((v) => ({ value: v, label: v })) },
      { key: "unit", label: "Unit", values: ["none", "ms", "s", "byte", "kb", "mb", "percent", "count"].map((v) => ({ value: v, label: v })) },
      ...placeKeys,
      ...deviceKeys,
    ],
    open: "tag:",
    maxDays: 90,
  },
  {
    id: "sessions",
    label: "Sessions",
    rows: "sessions",
    measures: [...basic, { value: "crash_free", label: "Crash-free sessions" }],
    groups: [{ value: "status", label: "Status" }, ...place],
    keys: [{ key: "status", label: "Session status", values: ["started", "ok", "abnormal", "crashed"].map((v) => ({ value: v, label: v })) }, ...placeKeys],
    open: "",
    maxDays: 8,
  },
];

/** The dataset with this ID, else errors. */
export function datasetOf(id: string): ExploreDataset {
  return datasets.find((d) => d.id === id) ?? datasets[0]!;
}

/**
 * A measured value in words: span durations in ms or s, crash-free as a percentage, counts in full, and a custom
 * metric's values (in the app's own unit) with up to 2 decimals.
 */
export function formatValue(measure: string, v: number, dataset = "spans"): string {
  if (dataset === "metrics" && measure !== "count" && measure !== "installations") return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (["avg", "p50", "p95", "max"].includes(measure)) return v < 1000 ? `${Math.round(v)} ms` : `${(v / 1000).toFixed(1)} s`;
  if (measure === "crash_free") return `${v.toFixed(1)}%`;
  return Math.round(v).toLocaleString("en-US");
}

/** The default query for a dataset: its count over the last 7 days (sessions 7 too), not grouped. */
export function defaultSpec(dataset: string): ExploreState {
  return { dataset: datasetOf(dataset).id, measure: "count", groupBy: "", query: "", days: 7 };
}

/** Periods a dataset offers, in days. */
export function periodsOf(d: ExploreDataset): number[] {
  return [1, 7, 14, 30, 90].filter((n) => n <= d.maxDays).concat(d.maxDays === 8 ? [8] : []);
}

/**
 * Every bucket of a period as the chart's axis keys, oldest first: UTC days ("2027-01-01"), or hours
 * ("2027-01-01T06:00") from the start of the period's first UTC day to the current hour.
 */
export function bucketsOf(days: number, interval: string, now = new Date()): string[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = today - (days - 1) * 86_400_000;
  if (interval !== "hour") return Array.from({ length: days }, (_, i) => new Date(start + i * 86_400_000).toISOString().slice(0, 10));
  const hours = Math.floor((now.getTime() - start) / 3_600_000) + 1;
  return Array.from({ length: hours }, (_, i) => new Date(start + i * 3_600_000).toISOString().slice(0, 16));
}
