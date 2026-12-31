import type { ErrorException, StackFrame } from "@patchpilot/api/customer";
import { panelClass } from "@patchpilot/ui/page";

import { DeviceText } from "../../device-text";
import { frameLocation, frameRuns } from "../../issue-rules";

/** One frame: its function, then where it is. Both are device input, so both stay plain text. */
function Frame({ frame }: { frame: StackFrame }) {
  return (
    <li className={`px-4 py-1.5 font-mono text-xs leading-5 ${frame.inApp ? "border-l-2 border-primary bg-muted/40 text-foreground" : "text-muted-foreground"}`}>
      <DeviceText className={frame.inApp ? "font-semibold" : undefined}>{frame.function || "<anonymous>"}</DeviceText>
      <span className="block break-all">
        <DeviceText>{frameLocation(frame)}</DeviceText>
      </span>
    </li>
  );
}

/**
 * An event's cause chain, the first thrown first. In-app frames stand out; runs of library frames fold away. When no
 * error carries frames, the platform's raw trace shows instead.
 */
export function CauseChain({ exceptions, rawTrace }: { exceptions: ErrorException[]; rawTrace: string }) {
  const framed = exceptions.some((e) => e.frames.length > 0);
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
          {e.frames.length > 0 ? (
            <ol aria-label="Frames" className="py-1">
              {frameRuns(e.frames).map((run, r) =>
                run.inApp ? (
                  run.frames.map((f, k) => <Frame key={`${r}-${k}`} frame={f} />)
                ) : (
                  <li key={r}>
                    <details>
                      <summary className="cursor-pointer px-4 py-1.5 text-xs text-muted-foreground hover:text-foreground">
                        {run.frames.length === 1 ? "1 library frame" : `${run.frames.length} library frames`}
                      </summary>
                      <ol>
                        {run.frames.map((f, k) => (
                          <Frame key={k} frame={f} />
                        ))}
                      </ol>
                    </details>
                  </li>
                ),
              )}
            </ol>
          ) : null}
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
