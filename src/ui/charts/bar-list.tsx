import type { ReactNode } from "react";

export type BarRow = { key: string; label: ReactNode; value: number; note?: ReactNode };

/**
 * Labelled horizontal bars on one scale: the label and value are text, the bar only shows size, so nothing depends
 * on color. `of` sets the scale (the largest value when omitted).
 */
export function BarList({ rows, of, label }: { rows: BarRow[]; of?: number; label: string }) {
  const max = Math.max(1, of ?? Math.max(0, ...rows.map((r) => r.value)));
  return (
    <ul aria-label={label} className="space-y-3">
      {rows.map((r) => (
        <li key={r.key} className="space-y-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 tabular-nums">
              {r.value.toLocaleString("en-US")}
              {r.note ? <span className="text-muted-foreground"> {r.note}</span> : null}
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted" aria-hidden>
            <div className="h-2 rounded-full bg-primary/75" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
