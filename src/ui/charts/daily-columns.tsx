"use client";

import { useState } from "react";

import { dayLabel, type Day } from "./days";

type Props = {
  /** One value per day, oldest first; days without data must be present with 0. */
  points: { day: Day; value: number }[];
  /** What a value counts, singular and plural, for the readout and the table. */
  unit: [string, string];
  /** Names the chart for screen readers. */
  label: string;
};

const H = 160;
const SLOT = 12;
const GAP = 2;

/**
 * Daily columns for one measure: a recessive baseline and top line, one column per day, and a readout line that
 * shows the hovered or focused day (the latest otherwise). A visually hidden table carries the same numbers.
 */
export function DailyColumns({ points, unit, label }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((p) => p.value));
  const shown = points[active ?? points.length - 1];
  const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? unit[0] : unit[1]}`;
  const width = points.length * SLOT;

  return (
    <figure className="space-y-2">
      <p className="text-sm tabular-nums" aria-live="polite">
        {shown ? (
          <>
            <span className="font-medium">{count(shown.value)}</span>
            <span className="text-muted-foreground"> on {dayLabel(shown.day)}</span>
          </>
        ) : null}
      </p>
      <div className="relative">
        <span className="absolute top-0 left-0 text-xs text-muted-foreground tabular-nums">{max.toLocaleString("en-US")}</span>
        <svg viewBox={`0 0 ${width} ${H}`} preserveAspectRatio="none" className="h-40 w-full" role="img" aria-label={label} onMouseLeave={() => setActive(null)}>
          <line x1={0} x2={width} y1={0.5} y2={0.5} className="stroke-border" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          {points.map((p, i) => {
            const h = p.value === 0 ? 0 : Math.max(2, (p.value / max) * (H - 16));
            return (
              <g key={p.day}>
                <rect x={i * SLOT + GAP / 2} y={H - h} width={SLOT - GAP} height={h} rx={2} className={active === i ? "fill-primary" : "fill-primary/75"} />
                <rect
                  x={i * SLOT}
                  y={0}
                  width={SLOT}
                  height={H}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${dayLabel(p.day)}: ${count(p.value)}`}
                  className="outline-none focus-visible:fill-foreground/10"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                />
              </g>
            );
          })}
          <line x1={0} x2={width} y1={H - 0.5} y2={H - 0.5} className="stroke-border" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      {points.length > 0 ? (
        <figcaption className="flex justify-between text-xs text-muted-foreground">
          <span>{dayLabel(points[0]!.day)}</span>
          <span>{dayLabel(points[points.length - 1]!.day)}</span>
        </figcaption>
      ) : null}
      <div className="sr-only">
        <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">{unit[1]}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.day}>
              <td>{dayLabel(p.day)}</td>
              <td>{p.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  );
}
