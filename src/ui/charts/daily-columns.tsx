"use client";

import { useState } from "react";

import { ChartValues } from "./chart-values";
import { dayLabel, type Day } from "./days";

type Props = {
  /** One value per day, oldest first; days without data must be present with 0. */
  points: { day: Day; value: number }[];
  /** What a value counts, singular and plural, for the readout and the table. */
  unit: [string, string];
  /** Names the chart for screen readers. */
  label: string;
  /** The last day is still being counted (today): its column is lighter and its readout says "so far". */
  partial?: boolean;
  /** Names a slot; days by default, so the same chart can show hours. */
  labelOf?: (day: Day) => string;
  /** Vertical rules at slots, such as the first event of a release. */
  markers?: { at: number; label: string }[];
};

const H = 160;
const SLOT = 12;
const GAP = 2;

/**
 * Daily columns for one measure: a recessive baseline and top line, one column per day, and a readout line that
 * shows the hovered, tapped or focused day (the latest otherwise). "Show values" opens a table with every number.
 */
export function DailyColumns({ points, unit, label, partial = false, labelOf = dayLabel, markers = [] }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((p) => p.value));
  const at = active ?? points.length - 1;
  const shown = points[at];
  const soFar = (i: number) => partial && i === points.length - 1;
  const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? unit[0] : unit[1]}`;
  const width = points.length * SLOT;

  return (
    <figure className="space-y-2">
      <p className="text-sm tabular-nums" aria-live="polite">
        {shown ? (
          <>
            <span className="font-medium">{count(shown.value)}</span>
            <span className="text-muted-foreground">
              {" "}
              on {labelOf(shown.day)}
              {soFar(at) ? " (so far)" : ""}
            </span>
          </>
        ) : null}
      </p>
      <div className="relative">
        <span className="absolute top-0 left-0 text-xs text-muted-foreground tabular-nums">{max.toLocaleString("en-US")}</span>
        <svg viewBox={`0 0 ${width} ${H}`} preserveAspectRatio="none" className="h-40 w-full touch-pan-y" role="img" aria-label={label} onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}>
          <line x1={0} x2={width} y1={0.5} y2={0.5} className="stroke-border" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          {points.map((p, i) => {
            const h = p.value === 0 ? 0 : Math.max(2, (p.value / max) * (H - 16));
            return (
              <g key={p.day}>
                <rect x={i * SLOT + GAP / 2} y={H - h} width={SLOT - GAP} height={h} rx={2} className={active === i ? "fill-primary" : soFar(i) ? "fill-primary/35" : "fill-primary/75"} />
                <rect
                  x={i * SLOT}
                  y={0}
                  width={SLOT}
                  height={H}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${labelOf(p.day)}${soFar(i) ? " so far" : ""}: ${count(p.value)}`}
                  className="outline-none focus-visible:fill-foreground/10"
                  onPointerEnter={() => setActive(i)}
                  onPointerDown={() => setActive(i)}
                  onFocus={() => setActive(i)}
                />
              </g>
            );
          })}
          {markers.map((m) => (
            <line key={m.label} x1={m.at * SLOT} x2={m.at * SLOT} y1={0} y2={H} className="stroke-info" strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          ))}
          <line x1={0} x2={width} y1={H - 0.5} y2={H - 0.5} className="stroke-border" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      {markers.length > 0 ? (
        <ul aria-label="Releases on the chart" className="flex flex-wrap gap-x-3 text-xs text-info">
          {markers.map((m) => (
            <li key={m.label}>
              {m.label} from {labelOf(points[m.at]?.day ?? "")}
            </li>
          ))}
        </ul>
      ) : null}
      {points.length > 0 ? (
        <figcaption className="flex justify-between text-xs text-muted-foreground">
          <span>{labelOf(points[0]!.day)}</span>
          {points.length > 2 ? <span>{labelOf(points[Math.floor((points.length - 1) / 2)]!.day)}</span> : null}
          <span>{labelOf(points[points.length - 1]!.day)}</span>
        </figcaption>
      ) : null}
      <ChartValues>
        <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">{unit[1]}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p, i) => (
            <tr key={p.day}>
              <td>
                {labelOf(p.day)}
                {soFar(i) ? " (so far)" : ""}
              </td>
              <td>{p.value.toLocaleString("en-US")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </ChartValues>
    </figure>
  );
}
