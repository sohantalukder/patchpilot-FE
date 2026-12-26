"use client";

import { useState } from "react";

import { dayLabel, type Day } from "./days";

export type LineSeries = {
  key: string;
  label: string;
  /** One value per entry of the chart's `days`. */
  values: number[];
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
};

const W = 600;
const H = 180;

/** The smallest 1, 2 or 5 times a power of ten at or above n. */
export function niceMax(n: number): number {
  if (n <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(n));
  return ([1, 2, 5, 10].find((m) => m * p >= n) ?? 10) * p;
}

/**
 * Lines over days on one axis, with a recessive grid. The legend doubles as the readout: it shows each series' value
 * on the hovered or focused day (the latest otherwise), so names and numbers are text, never color alone. A visually
 * hidden table carries every value.
 */
export function LineChart({ days, series, label, format = (n) => n.toLocaleString("en-US") }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const n = days.length;
  const x = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => H - (v / max) * H;
  const at = active ?? n - 1;
  const path = (values: number[]) => values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");

  return (
    <figure className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm" aria-live="polite">
        <span className="text-muted-foreground tabular-nums">{n ? dayLabel(days[at]!) : ""}</span>
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-baseline gap-1.5">
            <svg aria-hidden className="size-3 shrink-0 self-center" viewBox="0 0 12 12">
              <line x1="0" x2="12" y1="6" y2="6" stroke={s.color} strokeWidth={s.dashed ? 1.5 : 3} strokeDasharray={s.dashed ? "3 2" : undefined} />
            </svg>
            <span className="text-muted-foreground">{s.label}</span>
            <span className="font-medium tabular-nums">{s.values[at] === undefined ? "—" : format(s.values[at])}</span>
            {s.days?.[at] ? <span className="text-xs text-muted-foreground">({dayLabel(s.days[at])})</span> : null}
          </span>
        ))}
      </div>
      <div className="relative pl-10">
        {[max, max / 2, 0].map((v) => (
          <span key={v} className="absolute left-0 -translate-y-1/2 text-xs text-muted-foreground tabular-nums" style={{ top: `${(1 - v / max) * 100}%` }}>
            {format(v)}
          </span>
        ))}
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-44 w-full overflow-visible" role="img" aria-label={label} onMouseLeave={() => setActive(null)}>
            {[0, H / 2, H].map((gy) => (
              <line key={gy} x1={0} x2={W} y1={gy} y2={gy} className="stroke-border" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            ))}
            {active !== null ? <line x1={x(active)} x2={x(active)} y1={0} y2={H} className="stroke-muted-foreground/50" strokeWidth={1} vectorEffect="non-scaling-stroke" /> : null}
            {series.map((s) => (
              <path
                key={s.key}
                d={path(s.values)}
                fill="none"
                stroke={s.color}
                strokeWidth={s.dashed ? 1.5 : 2}
                strokeDasharray={s.dashed ? "5 4" : undefined}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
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
                aria-label={`${dayLabel(d)}: ${series.map((s) => `${s.label} ${format(s.values[i] ?? 0)}`).join(", ")}`}
                className="outline-none focus-visible:fill-foreground/5"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
              />
            ))}
          </svg>
          {n
            ? series
                .filter((s) => !s.dashed && s.values[at] !== undefined)
                .map((s) => (
                  <span
                    key={s.key}
                    aria-hidden
                    className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card"
                    style={{ left: `${(x(at) / W) * 100}%`, top: `${(y(s.values[at]!) / H) * 100}%`, background: s.color }}
                  />
                ))
            : null}
        </div>
      </div>
      {n ? (
        <figcaption className="flex justify-between pl-10 text-xs text-muted-foreground">
          <span>{dayLabel(days[0]!)}</span>
          {n > 2 ? <span>{dayLabel(days[Math.floor((n - 1) / 2)]!)}</span> : null}
          <span>{dayLabel(days[n - 1]!)}</span>
        </figcaption>
      ) : null}
      <div className="sr-only">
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
              <td>{dayLabel(d)}</td>
              {series.map((s) => (
                <td key={s.key}>{s.values[i] ?? ""}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  );
}
