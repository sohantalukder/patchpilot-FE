"use client";

import { Lock } from "lucide-react";
import type { ReactNode } from "react";

import { lastPeriod, presets, type Period } from "./insights-rules";

export type View = "total" | "platform" | "update";

export type Range = { kind: "preset"; days: number } | { kind: "custom"; period: Period };

const seg = "inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-sm transition-colors disabled:cursor-not-allowed";
const on = "bg-background font-medium text-foreground shadow-xs";
const off = "text-muted-foreground hover:text-foreground disabled:hover:text-muted-foreground";

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-0.5 rounded-lg bg-muted p-0.5">
      {children}
    </div>
  );
}

/**
 * The controls above the charts, in one row: the range (longer ones than the plan keeps are locked and name the
 * plan that keeps them), custom dates inside the plan's window, the comparison and the split.
 */
export function RangeBar({ range, onRange, earliest, today, unlock, compare, onCompare, canCompare, view, onView, splitDisabled }: {
  range: Range;
  onRange: (r: Range) => void;
  /** The first day the plan shows. */
  earliest: string;
  today: string;
  /** The plan that keeps `days`, or undefined when the current plan does. */
  unlock: (days: number) => string | undefined;
  compare: boolean;
  onCompare: (on: boolean) => void;
  canCompare: boolean;
  view: View;
  onView: (v: View) => void;
  /** The chart counts something not split by platform or update. */
  splitDisabled?: boolean;
}) {
  const custom = range.kind === "custom" ? range.period : undefined;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <Group label="Range">
        {presets.map((p) => {
          const plan = unlock(p.days);
          const active = range.kind === "preset" && range.days === p.days;
          return (
            <button
              key={p.key}
              type="button"
              aria-pressed={active}
              disabled={!!plan}
              title={plan ? `Your plan shows less. ${plan} keeps ${p.label}.` : undefined}
              onClick={() => onRange({ kind: "preset", days: p.days })}
              className={`${seg} ${active ? on : off}`}
            >
              {plan ? <Lock aria-hidden className="size-3" /> : null}
              {p.label}
              {plan ? <span className="text-xs">· {plan}</span> : null}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={!!custom}
          onClick={() => onRange({ kind: "custom", period: custom ?? { start: [earliest, lastPeriod(7, today).start].sort()[1]!, end: today } })}
          className={`${seg} ${custom ? on : off}`}
        >
          Custom
        </button>
      </Group>
      {custom ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-1.5">
            <span className="text-muted-foreground">From</span>
            <input
              id="insights-from"
              type="date"
              value={custom.start}
              min={earliest}
              max={custom.end}
              onChange={(e) => e.target.value && onRange({ kind: "custom", period: { start: e.target.value, end: custom.end } })}
              className="h-9 rounded-md border bg-background px-2 tabular-nums"
            />
          </label>
          <label className="flex items-center gap-1.5">
            <span className="text-muted-foreground">to</span>
            <input
              id="insights-to"
              type="date"
              value={custom.end}
              min={custom.start}
              max={today}
              onChange={(e) => e.target.value && onRange({ kind: "custom", period: { start: custom.start, end: e.target.value } })}
              className="h-9 rounded-md border bg-background px-2 tabular-nums"
            />
          </label>
        </div>
      ) : null}
      <span className="hidden flex-1 md:block" />
      <Group label="Split">
        {(
          [
            ["total", "Total"],
            ["platform", "By platform"],
            ["update", "By update"],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            disabled={splitDisabled && v !== "total"}
            title={splitDisabled && v !== "total" ? "Only daily counts split by platform or update." : undefined}
            onClick={() => onView(v)}
            className={`${seg} ${view === v ? on : off} disabled:opacity-50`}
          >
            {label}
          </button>
        ))}
      </Group>
      <label className={`flex items-center gap-2 text-sm ${canCompare ? "" : "text-muted-foreground"}`} title={canCompare ? undefined : "Your plan doesn't keep the period before this one."}>
        <input id="insights-compare" type="checkbox" checked={compare && canCompare} disabled={!canCompare} onChange={(e) => onCompare(e.target.checked)} className="size-4 accent-[var(--chart-1)]" />
        Compare with the period before
      </label>
    </div>
  );
}

