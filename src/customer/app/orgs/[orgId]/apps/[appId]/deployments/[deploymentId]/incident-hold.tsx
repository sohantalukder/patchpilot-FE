"use client";

import type { DeploymentHold } from "@patchpilot/api/customer";
import { TriangleAlert } from "lucide-react";

import { formatTimestamp } from "../../../../../../dates";

/** PatchPilot's incident hold (ADR-0021): the deployment stays paused until support releases it; withdrawing still works. */
export function IncidentHold({ hold }: { hold: DeploymentHold }) {
  const since = formatTimestamp(hold.holdTime);
  return (
    <div role="status" className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning-soft p-4 text-sm">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-warning">PatchPilot is holding this deployment paused</p>
        <p className="mt-1 max-w-[80ch] text-foreground/85">{hold.reason}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {hold.staffName}
          {since ? (
            <>
              {" · "}
              <time dateTime={since.iso}>{since.text}</time>
            </>
          ) : null}
          {" · "}New installations don&apos;t get it. Contact support to release the hold; you can still withdraw it.
        </p>
      </div>
    </div>
  );
}
