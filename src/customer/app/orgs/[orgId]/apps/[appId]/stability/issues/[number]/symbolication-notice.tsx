import type { IssueEvent } from "@patchpilot/api/customer";
import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { CliCommand } from "../../../cli-command";
import { otaMapsNote, shortBundle, uploadMapCommand } from "../../source-map-rules";

/** The amber box an unreadable stack gets: what is missing in plain words, then what to do. */
function Notice({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div role="note" className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning-soft p-4 text-sm">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="font-medium text-warning">{title}</p>
        {children}
      </div>
    </div>
  );
}

/**
 * Whether the shown event's JavaScript frames were read with a source map: the missing file and its upload command,
 * an app that didn't say which bundle ran, or a small caption naming the map used. Nothing when no map was needed.
 */
export function SymbolicationNotice({ event }: { event: Pick<IssueEvent, "symbolication" | "bundleSha256" | "platform"> }) {
  const bundle = (
    <span className="font-mono text-[13px]" title={event.bundleSha256}>
      {shortBundle(event.bundleSha256)}
    </span>
  );
  if (event.symbolication === "missing") {
    return (
      <Notice title={<>This stack isn&apos;t readable yet: no source map was uploaded for bundle {bundle}</>}>
        <p className="text-foreground/85">Upload the map built with this bundle to see your files, functions and lines here.</p>
        <CliCommand command={uploadMapCommand(event.platform || "<android|ios>")} />
        <p className="text-foreground/85">{otaMapsNote}</p>
      </Notice>
    );
  }
  if (event.symbolication === "no_digest") {
    return (
      <Notice title="This stack isn't readable: the app didn't report which bundle ran">
        <p className="text-foreground/85">
          Update the monitor SDK. Version 0.1.0 and later report the bundle in release builds, so PatchPilot can find its source map.
        </p>
      </Notice>
    );
  }
  if (event.symbolication === "ok") {
    return <p className="text-xs text-muted-foreground">Read with the source map for bundle {bundle}</p>;
  }
  return null;
}
