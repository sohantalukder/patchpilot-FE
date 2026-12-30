"use client";

import { useState } from "react";

import { ChartValues } from "./chart-values";

/** One UTC hour's count, as the API sends it. */
export type HourCount = { day: string; hour: number; count: number };

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const short = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const weekday: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

/** Counts added up per weekday (Monday first) and hour in timeZone, from UTC hours. */
export function byWeekHour(points: HourCount[], timeZone?: string): number[][] {
  const grid = days.map(() => Array<number>(24).fill(0));
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", hour: "numeric", hourCycle: "h23" });
  for (const p of points) {
    const parts = fmt.formatToParts(new Date(Date.parse(`${p.day}T00:00:00Z`) + p.hour * 3_600_000));
    const d = weekday[parts.find((x) => x.type === "weekday")!.value]!;
    const h = Number(parts.find((x) => x.type === "hour")!.value) % 24;
    grid[d]![h]! += p.count;
  }
  return grid;
}

/** An hour of the day as "3 PM–4 PM" in the viewer's locale. */
export function hourRange(h: number): string {
  const f = (n: number) => new Date(2026, 0, 1, n % 24).toLocaleTimeString(undefined, { hour: "numeric" });
  return `${f(h)}–${f(h + 1)}`;
}

/** The weekday and hour with the fewest and the most counts (the first of any tie). */
export function extremes(grid: number[][]): { low: [number, number]; high: [number, number] } {
  let low: [number, number] = [0, 0];
  let high: [number, number] = [0, 0];
  grid.forEach((row, d) =>
    row.forEach((v, h) => {
      if (v < grid[low[0]]![low[1]]!) low = [d, h];
      if (v > grid[high[0]]![high[1]]!) high = [d, h];
    }),
  );
  return { low, high };
}

/**
 * A weekday-by-hour grid in the viewer's time zone, one hue from light to dark. A readout names the hovered or focused
 * or tapped cell, a line names the quietest and busiest hours, and "Show values" opens a table with every value.
 */
export function WeekHourHeatmap({ points, unit, label, timeZone }: { points: HourCount[]; unit: [string, string]; label: string; /** Defaults to the viewer's. */ timeZone?: string }) {
  const [active, setActive] = useState<[number, number] | null>(null);
  const grid = byWeekHour(points, timeZone);
  const max = Math.max(1, ...grid.flat());
  const { low, high } = extremes(grid);
  const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? unit[0] : unit[1]}`;
  const zone = timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <figure className="space-y-3">
      <p className="min-h-5 text-sm tabular-nums" aria-live="polite">
        {active ? (
          <>
            <span className="font-medium">{count(grid[active[0]]![active[1]]!)}</span>
            <span className="text-muted-foreground">
              {" "}
              on {days[active[0]]}s, {hourRange(active[1])}
            </span>
          </>
        ) : (
          <span className="text-muted-foreground">
            Fewest on {days[low[0]]}s, {hourRange(low[1])}. Most on {days[high[0]]}s, {hourRange(high[1])}.
          </span>
        )}
      </p>
      <div>
        <div
          role="img"
          aria-label={label}
          className="grid touch-pan-y grid-cols-[2rem_repeat(24,minmax(0,1fr))] gap-px text-[11px] text-muted-foreground sm:gap-0.5"
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
        >
          {grid.map((row, d) => (
            <div key={d} className="contents">
              <span className="self-center">{short[d]}</span>
              {row.map((v, h) => (
                <span
                  key={h}
                  tabIndex={0}
                  aria-label={`${days[d]}, ${hourRange(h)}: ${count(v)}`}
                  onPointerEnter={() => setActive([d, h])}
                  onPointerDown={() => setActive([d, h])}
                  onFocus={() => setActive([d, h])}
                  className={`aspect-square rounded-[3px] outline-offset-1 focus-visible:outline-2 focus-visible:outline-ring ${v === 0 ? "bg-muted" : ""}`}
                  style={v === 0 ? undefined : { background: `color-mix(in oklab, var(--chart-1) ${Math.round(15 + 85 * (v / max))}%, transparent)` }}
                />
              ))}
            </div>
          ))}
          <span />
          {Array.from({ length: 24 }, (_, h) => (
            <span key={h} className="relative h-4">
              {h % 6 === 0 ? (
                <span className="absolute left-0 whitespace-nowrap">{new Date(2026, 0, 1, h).toLocaleTimeString(undefined, { hour: "numeric" })}</span>
              ) : null}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>Your time zone ({zone}).</span>
        <span className="flex items-center gap-1.5" aria-hidden>
          Fewer
          {[15, 40, 65, 100].map((p) => (
            <span key={p} className="size-3 rounded-[3px]" style={{ background: `color-mix(in oklab, var(--chart-1) ${p}%, transparent)` }} />
          ))}
          More
        </span>
      </figcaption>
      <ChartValues>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              {Array.from({ length: 24 }, (_, h) => (
                <th key={h} scope="col">
                  {hourRange(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, d) => (
              <tr key={d}>
                <th scope="row">{days[d]}</th>
                {row.map((v, h) => (
                  <td key={h}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </ChartValues>
    </figure>
  );
}
