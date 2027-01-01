"use client";

import { timestampMs } from "@bufbuild/protobuf/wkt";
import type { TraceError, TraceSpan } from "@patchpilot/api/customer";

import { DeviceText } from "./device-text";

/** The text a duration reads as: milliseconds under a second, else seconds to one decimal. */
export function durationText(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

/** A span's or an error's time in Unix milliseconds; 0 when unset. */
export function msOf(s: { time?: TraceSpan["time"] }): number {
  return s.time ? Number(timestampMs(s.time)) : 0;
}

/** How long a trace ran: from its first span's start to the last span's end. */
export function traceLengthMs(spans: TraceSpan[]): number {
  if (!spans.length) return 0;
  return Math.max(...spans.map((s) => msOf(s) + Number(s.durationMs))) - Math.min(...spans.map(msOf));
}

/** Spans in tree order (each after its parent, siblings by start) with their depth; a span whose parent is missing sits at the top. */
export function spanTree(spans: TraceSpan[]): { span: TraceSpan; depth: number }[] {
  const ids = new Set(spans.map((s) => s.spanId));
  const children = new Map<string, TraceSpan[]>();
  for (const s of spans) {
    const parent = s.parentSpanId && ids.has(s.parentSpanId) && s.parentSpanId !== s.spanId ? s.parentSpanId : "";
    children.set(parent, [...(children.get(parent) ?? []), s]);
  }
  const out: { span: TraceSpan; depth: number }[] = [];
  const seen = new Set<string>();
  const walk = (parent: string, depth: number) => {
    for (const s of children.get(parent) ?? []) {
      if (seen.has(s.spanId)) continue;
      seen.add(s.spanId);
      out.push({ span: s, depth });
      walk(s.spanId, depth + 1);
    }
  };
  walk("", 0);
  return out;
}

const opTone: Record<string, string> = { "ui.load": "bg-info", "ui.action": "bg-warning", "http.client": "bg-success" };

/**
 * A trace as a waterfall: a row per span in tree order with its op, description and duration, a bar on one time axis,
 * and a dashed line where each error happened. Failed spans are red and say their status. With onSelect the rows are
 * buttons and the chosen one is marked.
 */
export function TraceWaterfall({ spans, errors, selected, onSelect }: { spans: TraceSpan[]; errors: TraceError[]; selected?: string; onSelect?: (spanId: string) => void }) {
  const rows = spanTree(spans);
  const at = msOf;
  const start = Math.min(...spans.map(at));
  const end = Math.max(...spans.map((s) => at(s) + Number(s.durationMs)), ...errors.map(at));
  const total = Math.max(1, end - start);
  const pct = (ms: number) => `${((ms / total) * 100).toFixed(2)}%`;
  const marks = errors.filter((e) => e.time).map((e) => ({ left: pct(at(e) - start), label: e.type }));
  const ticks = [0, 0.25, 0.5, 0.75].map((f) => ({ left: `${f * 100}%`, label: f === 0 ? "0" : durationText(total * f) }));
  const grid = "grid grid-cols-[minmax(0,1fr)_4rem] items-center gap-x-3 gap-y-1 px-4 py-1.5 sm:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_4rem]";

  return (
    <div className="text-sm">
      <div aria-hidden className={`${grid} text-xs text-muted-foreground`}>
        <span>Span</span>
        <span className="relative order-3 col-span-2 h-4 sm:order-none sm:col-span-1">
          {ticks.map((t) => (
            <span key={t.left} className="absolute font-mono" style={{ left: t.left }}>
              {t.label}
            </span>
          ))}
        </span>
        <span className="text-right">Duration</span>
      </div>
      <ul aria-label="Spans">
      {rows.map(({ span: s, depth }) => {
        const failed = s.status !== "ok";
        const label = (
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5" style={{ paddingLeft: `${Math.min(depth, 6) * 1.1}rem` }}>
            <span className="shrink-0 font-mono text-xs text-muted-foreground">{s.op}</span>
            <DeviceText className="max-w-full min-w-0 truncate">{s.description}</DeviceText>
            {failed ? <span className="shrink-0 rounded bg-destructive/15 px-1.5 text-xs font-medium text-destructive">{s.status.replace("_", " ")}</span> : null}
          </span>
        );
        const bar = (
          <span className="relative order-3 col-span-2 block h-4 sm:order-none sm:col-span-1" aria-hidden>
            <span
              className={`absolute top-1 h-2 rounded-[2px] ${failed ? "bg-destructive" : (opTone[s.op] ?? "bg-muted-foreground")}`}
              style={{ left: pct(at(s) - start), width: `max(3px, ${pct(Number(s.durationMs))})` }}
            />
            {marks.map((m, i) => (
              <span key={i} className="absolute -top-1.5 -bottom-1.5 border-l border-dashed border-destructive" style={{ left: m.left }} />
            ))}
          </span>
        );
        const cells = (
          <>
            {label}
            {bar}
            <span className="text-right font-mono text-xs">{durationText(Number(s.durationMs))}</span>
          </>
        );
        const on = selected === s.spanId;
        return (
          <li key={s.spanId} className="border-t">
            {onSelect ? (
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onSelect(s.spanId)}
                className={`${grid} w-full text-left hover:bg-muted/40 ${on ? "bg-muted/60 shadow-[inset_2px_0_0_var(--color-primary)]" : ""}`}
              >
                {cells}
              </button>
            ) : (
              <div className={`${grid} ${failed ? "bg-destructive/5" : ""}`}>{cells}</div>
            )}
          </li>
        );
      })}
      </ul>
      {marks.length ? (
        <p className="border-t px-4 py-2 text-xs text-muted-foreground">
          <span className="text-destructive">Error</span> {marks.map((m) => m.label).join(", ")}: the dashed line marks when it happened.
        </p>
      ) : null}
    </div>
  );
}
