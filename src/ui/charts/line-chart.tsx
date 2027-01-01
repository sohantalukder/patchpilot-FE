"use client";

import { useState, type PointerEvent } from "react";

import { ChartValues } from "./chart-values";
import { dayLabel, type Day } from "./days";

export type LineSeries = {
  key: string;
  label: string;
  /** One value per entry of the chart's `days`; undefined where there is none, drawn as a gap and read as "—". */
  values: (number | undefined)[];
  /** A CSS color, such as var(--chart-1). */
  color: string;
  /** Drawn dashed and thinner: a comparison, not a measure of its own. */
  dashed?: boolean;
  /** The dates the values belong to when they differ from the chart's days (a previous period). */
  days?: Day[];
};

type Props = {
  days: Day[];
  series: LineSeries[];
  /** Names the chart for screen readers and the table. */
  label: string;
  format?: (n: number) => string;
  /** The last day is still being counted (today): its segment is dotted and its readout says "so far". */
  partial?: boolean;
  /** Names an entry of `days` on the axis and in readouts; entries may be hours with a matching labelOf. */
  labelOf?: (day: Day) => string;
};

const W = 600;
const H = 180;
const MAX_DATE_LABELS = 6;
const MARKERS_UP_TO = 14;

/** The smallest 1, 2 or 5 times a power of ten at or above n. */
export function niceMax(n: number): number {
  if (n <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(n));
  return ([1, 2, 5, 10].find((m) => m * p >= n) ?? 10) * p;
}

/** Axis values from 0 to niceMax(n) in 2 to 6 whole steps, such as 0, 25, 50, 75, 100. */
export function axisTicks(n: number): number[] {
  const top = niceMax(n);
  const parts = [4, 5, 2].find((p) => Number.isInteger(top / p)) ?? 1;
  return Array.from({ length: parts + 1 }, (_, i) => (top / parts) * i);
}

/** Up to `count` indexes of n at an even step, always the first and the last (the last may sit a little closer). */
export function spread(n: number, count = MAX_DATE_LABELS): number[] {
  if (n <= 1) return n ? [0] : [];
  const step = Math.ceil((n - 1) / (count - 1));
  const at = Array.from({ length: Math.ceil((n - 1) / step) }, (_, i) => i * step);
  if (n - 1 - at.at(-1)! < step / 2) at.pop();
  return [...at, n - 1];
}

/**
 * Lines over days on one axis, with a recessive grid. The legend doubles as the readout: it shows each series' value
 * on the hovered, tapped or focused day (the latest otherwise), so names and numbers are text, never color alone.
 * "Show values" opens a table with every value.
 */
export function LineChart({ days, series, label, format = (n) => n.toLocaleString("en-US"), partial = false, labelOf = dayLabel }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const ticks = axisTicks(Math.max(0, ...series.flatMap((s) => s.values.filter((v) => v !== undefined))));
  const max = ticks.at(-1)!;
  const n = days.length;
  const x = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => H - (v / max) * H;
  const at = active ?? n - 1;
  const cut = partial && n > 1 ? n - 1 : n;
  const path = (values: (number | undefined)[], from = 0) => {
    let pen = "M";
    return values
      .map((v, i) => {
        if (i < from || v === undefined) {
          pen = "M";
          return "";
        }
        const step = `${pen}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
        pen = "L";
        return step;
      })
      .join(" ");
  };
  const leave = (e: PointerEvent) => {
    if (e.pointerType === "mouse") setActive(null);
  };
  const solid = series.filter((s) => !s.dashed);

  return (
    <figure className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm" aria-live="polite">
        <span className="text-muted-foreground tabular-nums">
          {n ? labelOf(days[at]!) : ""}
          {partial && at === n - 1 ? " (so far)" : ""}
        </span>
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-baseline gap-1.5">
            <svg aria-hidden className="size-3 shrink-0 self-center" viewBox="0 0 12 12">
              <line x1="0" x2="12" y1="6" y2="6" stroke={s.color} strokeWidth={s.dashed ? 1.5 : 3} strokeDasharray={s.dashed ? "3 2" : undefined} />
            </svg>
            <span className="text-muted-foreground">{s.label}</span>
            <span className="font-medium tabular-nums">{s.values[at] === undefined ? "—" : format(s.values[at])}</span>
            {s.days?.[at] ? <span className="text-xs text-muted-foreground">({labelOf(s.days[at])})</span> : null}
          </span>
        ))}
      </div>
      <div className="relative pl-12">
        {ticks.map((v) => (
          <span key={v} className="absolute left-0 -translate-y-1/2 text-xs text-muted-foreground tabular-nums" style={{ top: `${(1 - v / max) * 100}%` }}>
            {format(v)}
          </span>
        ))}
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-44 w-full touch-pan-y overflow-visible" role="img" aria-label={label} onPointerLeave={leave}>
            {ticks.map((v) => (
              <line key={v} x1={0} x2={W} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            ))}
            {active !== null ? <line x1={x(active)} x2={x(active)} y1={0} y2={H} className="stroke-muted-foreground/50" strokeWidth={1} vectorEffect="non-scaling-stroke" /> : null}
            {series.map((s) => (
              <g key={s.key} fill="none" stroke={s.color} strokeLinejoin="round" strokeLinecap="round">
                <path
                  d={path(s.dashed ? s.values : s.values.slice(0, cut))}
                  strokeWidth={s.dashed ? 1.5 : 2}
                  strokeDasharray={s.dashed ? "5 4" : undefined}
                  vectorEffect="non-scaling-stroke"
                />
                {!s.dashed && cut < n ? <path d={path(s.values, n - 2)} strokeWidth={2} strokeDasharray="2 4" vectorEffect="non-scaling-stroke" /> : null}
              </g>
            ))}
            {days.map((d, i) => (
              <rect
                key={d}
                x={n <= 1 ? 0 : x(i) - W / (n - 1) / 2}
                y={0}
                width={n <= 1 ? W : W / (n - 1)}
                height={H}
                fill="transparent"
                tabIndex={0}
                aria-label={`${labelOf(d)}${partial && i === n - 1 ? " so far" : ""}: ${series.map((s) => `${s.label} ${s.values[i] === undefined ? "no data" : format(s.values[i])}`).join(", ")}`}
                className="outline-none focus-visible:fill-foreground/5"
                onPointerEnter={() => setActive(i)}
                onPointerDown={() => setActive(i)}
                onFocus={() => setActive(i)}
              />
            ))}
          </svg>
          {n
            ? solid.flatMap((s) =>
                (n <= MARKERS_UP_TO ? days.map((_, i) => i) : [at])
                  .filter((i) => s.values[i] !== undefined)
                  .map((i) => (
                    <span
                      key={`${s.key}-${i}`}
                      aria-hidden
                      className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card ${i === at ? "size-2.5" : "size-1.5"}`}
                      style={{ left: `${(x(i) / W) * 100}%`, top: `${(y(s.values[i]!) / H) * 100}%`, background: s.color }}
                    />
                  )),
              )
            : null}
        </div>
      </div>
      {n ? (
        <figcaption className="relative ml-12 h-4 text-xs text-muted-foreground tabular-nums">
          {spread(n).map((i, k, all) => (
            <span
              key={i}
              className={`absolute top-0 whitespace-nowrap ${k === 0 ? "" : k === all.length - 1 ? "-translate-x-full" : "-translate-x-1/2"}`}
              style={{ left: `${(x(i) / W) * 100}%` }}
            >
              {labelOf(days[i]!)}
            </span>
          ))}
        </figcaption>
      ) : null}
      <ChartValues>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              {series.map((s) => (
                <th key={s.key} scope="col">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((d, i) => (
              <tr key={d}>
                <td>
                  {labelOf(d)}
                  {partial && i === n - 1 ? " (so far)" : ""}
                </td>
                {series.map((s) => (
                  <td key={s.key}>{s.values[i] === undefined ? "" : format(s.values[i])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </ChartValues>
    </figure>
  );
}
