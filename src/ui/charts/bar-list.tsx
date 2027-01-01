"use client";

import { useState, type ReactNode } from "react";

export type BarRow = { key: string; label: ReactNode; value: number; note?: ReactNode };

/**
 * Labelled horizontal bars on one scale: the label and value are text, the bar only shows size, so nothing depends
 * on color. Long labels wrap rather than being cut. `of` sets the scale (the largest value when omitted); `limit`
 * shows that many rows first, with a button for the rest.
 */
export function BarList({ rows, of, label, limit, format = (n) => n.toLocaleString("en-US") }: {
  rows: BarRow[];
  of?: number;
  label: string;
  limit?: number;
  /** Writes a value, such as a duration with its unit. */
  format?: (n: number) => string;
}) {
  const [all, setAll] = useState(false);
  const max = Math.max(1, of ?? Math.max(0, ...rows.map((r) => r.value)));
  const hidden = limit !== undefined && !all ? Math.max(0, rows.length - limit) : 0;
  return (
    <div className="space-y-2">
      <ul aria-label={label} className="space-y-3">
        {rows.slice(0, rows.length - hidden).map((r) => (
          <li key={r.key} className="space-y-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 break-words">{r.label}</span>
              <span className="shrink-0 tabular-nums">
                {format(r.value)}
                {r.note ? <span className="text-muted-foreground"> {r.note}</span> : null}
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted" aria-hidden>
              <div className="h-2 rounded-full bg-primary/75" style={{ width: `${Math.min(100, (r.value / max) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {limit !== undefined && rows.length > limit ? (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll(!all)}
          className="inline-flex min-h-8 items-center text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {all ? "Show fewer" : `Show all ${rows.length}`}
        </button>
      ) : null}
    </div>
  );
}
