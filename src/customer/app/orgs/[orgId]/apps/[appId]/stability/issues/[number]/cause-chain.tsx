import type { ErrorException, ErrorThread, SourceContext, StackFrame } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { panelClass } from "@patchpilot/ui/page";

import { DeviceText } from "../../device-text";
import { frameLocation, frameRuns } from "../../issue-rules";
import { excerptRows } from "../../source-map-rules";

/** The source around a frame, numbered, with the frame's own line marked. Source text is plain text, one line per row. */
function SourceExcerpt({ context, line }: { context: SourceContext; line: bigint }) {
  return (
    <pre aria-label="Source" className="mt-1.5 overflow-x-auto rounded-md border bg-background py-1 font-mono text-xs leading-5">
      {excerptRows(context, line).map((r, i) => (
        <span key={i} className={`flex min-w-fit pr-3 ${r.here ? "bg-primary/10 font-semibold text-foreground" : "text-muted-foreground"}`}>
          <span className={`w-12 shrink-0 border-r pr-2 text-right tabular-nums select-none ${r.here ? "border-primary" : ""}`}>{r.number ?? ""}</span>
          {r.here ? <span className="sr-only"> (this frame&apos;s line) </span> : null}
          <span className="pl-3 whitespace-pre">
            <DeviceText>{r.text}</DeviceText>
          </span>
        </span>
      ))}
    </pre>
  );
}

/** Where an in-app frame is in the app's repository, from its code mappings (ADR-0052 §1). */
export type SourceLink = (frame: StackFrame) => string | undefined;

/** One frame: its function, then where it is, then its source when the server sent it. All device input, all plain text. */
function Frame({ frame, open, sourceLink }: { frame: StackFrame; open: boolean; sourceLink?: SourceLink }) {
  const href = frame.inApp ? sourceLink?.(frame) : undefined;
  return (
    <li className={`px-4 py-1.5 font-mono text-xs leading-5 ${frame.inApp ? "border-l-2 border-primary bg-muted/40 text-foreground" : "text-muted-foreground"}`}>
      <DeviceText className={frame.inApp ? "font-semibold" : undefined}>{frame.function || "<anonymous>"}</DeviceText>
      <span className="block break-all">
        <DeviceText>{frameLocation(frame)}</DeviceText>
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="ml-2 font-sans text-primary underline-offset-4 hover:underline">
            Open in repository<span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : null}
      </span>
      {frame.context ? (
        <details open={open}>
          <summary className="w-fit cursor-pointer font-sans text-muted-foreground hover:text-foreground">Source</summary>
          <SourceExcerpt context={frame.context} line={frame.line} />
        </details>
      ) : null}
    </li>
  );
}

/** How the stack shows: folded to the app's frames, every frame, or as text to copy. */
export type StackView = "relevant" | "full" | "raw";

/** The chain as plain text, innermost frame first: the device's raw trace when no error carries frames. */
export function rawStack(exceptions: ErrorException[], rawTrace: string): string {
  if (!exceptions.some((e) => e.frames.length > 0)) return rawTrace;
  return exceptions
    .map((e, i) => [`${i > 0 ? "Caused by: " : ""}${e.type || "Error"}${e.message ? `: ${e.message}` : ""}`, ...e.frames.map((f) => `    at ${f.function || "<anonymous>"} (${frameLocation(f)})`)].join("\n"))
    .join("\n");
}

/** Frames in the order given: in-app frames stand out, runs of library frames fold away unless `full`, and `top` opens its source. */
function FrameList({ frames, top, label, full = false, sourceLink }: { frames: StackFrame[]; top?: StackFrame; label: string; full?: boolean; sourceLink?: SourceLink }) {
  return (
    <ol aria-label={label} className="py-1">
      {frameRuns(frames).map((run, r) =>
        run.inApp || full ? (
          run.frames.map((f, k) => <Frame key={`${r}-${k}`} frame={f} open={f === top} sourceLink={sourceLink} />)
        ) : (
          <li key={r}>
            <details>
              <summary className="cursor-pointer px-4 py-1.5 text-xs text-muted-foreground hover:text-foreground">
                {run.frames.length === 1 ? "1 library frame" : `${run.frames.length} library frames`}
              </summary>
              <ol>
                {run.frames.map((f, k) => (
                  <Frame key={k} frame={f} open={false} />
                ))}
              </ol>
            </details>
          </li>
        ),
      )}
    </ol>
  );
}

/**
 * The app's threads when it hung or crashed, from Android's own report: each folded, the failing one marked. Every
 * name and frame is device input, shown as plain text.
 */
export function ThreadList({ threads }: { threads: ErrorThread[] }) {
  if (threads.length === 0) return null;
  return (
    <section className={panelClass} aria-label="Threads">
      <h3 className="border-b px-4 py-3 text-sm font-semibold">Threads ({threads.length})</h3>
      <ul className="divide-y">
        {threads.map((t, i) => (
          <li key={i}>
            <details>
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 py-2 text-sm hover:bg-muted/40">
                <DeviceText className="min-w-0 truncate font-mono text-xs">{t.name || "(unnamed)"}</DeviceText>
                {t.failing ? <Badge variant="danger">Failing</Badge> : null}
                <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
                  {t.frames.length === 1 ? "1 frame" : `${t.frames.length} frames`}
                </span>
              </summary>
              {t.frames.length > 0 ? <FrameList frames={t.frames} label={`Frames of ${t.name || "thread"}`} /> : null}
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * An event's cause chain, the first thrown first. In-app frames stand out; runs of library frames fold away. Frames
 * with source show it on demand, opened for the top in-app one. When no error carries frames, the raw trace shows instead.
 */
export function CauseChain({
  exceptions,
  rawTrace,
  view = "relevant",
  oldestFirst = false,
  sourceLink,
}: {
  exceptions: ErrorException[];
  rawTrace: string;
  view?: StackView;
  oldestFirst?: boolean;
  sourceLink?: SourceLink;
}) {
  const framed = exceptions.some((e) => e.frames.length > 0);
  const top = exceptions.flatMap((e) => e.frames).find((f) => f.inApp && f.context);
  if (view === "raw") {
    return (
      <pre aria-label="Raw stack trace" className="overflow-x-auto rounded-lg border bg-background p-4 font-mono text-xs leading-5">
        <DeviceText>{rawStack(exceptions, rawTrace)}</DeviceText>
      </pre>
    );
  }
  return (
    <div className="space-y-4">
      {exceptions.map((e, i) => (
        <article key={i} className={panelClass} aria-label={i === 0 ? "Error" : `Cause ${i}`}>
          <header className="border-b px-4 py-3">
            {i > 0 ? <p className="text-xs text-muted-foreground">Caused by</p> : null}
            <h3 className="text-sm font-semibold break-words">
              <DeviceText>{e.type || "Error"}</DeviceText>
            </h3>
            {e.message ? <DeviceText className="mt-1 block text-sm break-words whitespace-pre-wrap">{e.message}</DeviceText> : null}
          </header>
          {e.frames.length > 0 ? <FrameList frames={oldestFirst ? [...e.frames].reverse() : e.frames} top={top} label="Frames" full={view === "full"} sourceLink={sourceLink} /> : null}
        </article>
      ))}
      {!framed && rawTrace ? (
        <div className={panelClass}>
          <h3 className="border-b px-4 py-3 text-sm font-semibold">Raw trace</h3>
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-5">
            <DeviceText>{rawTrace}</DeviceText>
          </pre>
        </div>
      ) : null}
      {exceptions.length === 0 && !rawTrace ? <p className="text-sm text-muted-foreground">This event carried no stack.</p> : null}
    </div>
  );
}
