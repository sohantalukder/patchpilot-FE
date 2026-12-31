"use client";

import type { Frames } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { panelClass } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { api } from "../../../../../../../api";
import { orgKeys } from "../../../../../queries";
import { dataUrl } from "./screenshot-panel";

/** What the console says in place of frames it can't show. */
export const framesStateText: Record<string, string> = {
  waiting: "The device hasn't sent these frames yet. It sends them once the error itself was accepted.",
  rejected: "The device sent frames that didn't match what the error named, so PatchPilot didn't keep them.",
  deleted: "These frames were deleted: frames are kept 14 days, and an owner or admin can purge them sooner.",
};

/** "12 s before", or "at the error" for a frame taken in its last second. */
export function beforeLabel(ms: number) {
  return ms < 1000 ? "at the error" : `${Math.round(ms / 1000)} s before`;
}

/**
 * The masked frames of the 30 seconds before the error: a strip of thumbnails, oldest first, and the chosen frame
 * larger. Shown only on sensitive reads; the frames come as bytes inside an RPC answer.
 */
export function FrameStrip({ orgId, appId, frames }: { orgId: string; appId: string; frames: Frames }) {
  const ready = frames.state === "ready";
  const images = useQuery({
    queryKey: [...orgKeys.monitoringSetup(orgId, appId), "frames", frames.id],
    queryFn: () => api.monitoring.getFrames({ organizationId: orgId, appId, id: frames.id }),
    enabled: ready,
    staleTime: Infinity,
  });
  const jpegs = images.data?.jpegs;
  const urls = useMemo(() => jpegs?.map(dataUrl) ?? [], [jpegs]);
  const [chosen, setChosen] = useState<number>();
  const last = urls.length - 1;
  const at = Math.min(chosen ?? last, last);
  const item = frames.items[at];

  return (
    <figure className={`${panelClass} space-y-3 p-4`}>
      <figcaption className="text-sm font-medium">The 30 seconds before</figcaption>
      {!ready ? (
        <p className="text-sm text-muted-foreground">{framesStateText[frames.state] ?? framesStateText.deleted}</p>
      ) : images.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The frames couldn&apos;t be loaded.{" "}
          <button type="button" className="underline underline-offset-4" onClick={() => void images.refetch()}>
            Try again
          </button>
        </p>
      ) : urls.length === 0 ? (
        <p className="text-sm text-muted-foreground">Loading frames…</p>
      ) : (
        <>
          <div className="flex items-center justify-center gap-3">
            <button type="button" className={buttonClass.secondary} disabled={at === 0} onClick={() => setChosen(at - 1)}>
              Older
            </button>
            <div className="w-full max-w-[14rem] overflow-hidden rounded-lg border bg-muted" style={{ aspectRatio: `${item?.width ?? 9} / ${item?.height ?? 16}` }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of bytes from the API, nothing for next/image to optimize */}
              <img src={urls[at]} alt={`The app's screen ${beforeLabel(item?.msBefore ?? 0)} the error, masked`} className="size-full object-contain" />
            </div>
            <button type="button" className={buttonClass.secondary} disabled={at === last} onClick={() => setChosen(at + 1)}>
              Newer
            </button>
          </div>
          <p className="text-center text-sm text-muted-foreground" aria-live="polite">
            Frame {at + 1} of {urls.length}, {beforeLabel(item?.msBefore ?? 0)}
          </p>
          <ol aria-label="Frames, oldest first" className="flex gap-2 overflow-x-auto pb-1">
            {urls.map((u, i) => (
              <li key={i} className="shrink-0">
                <button
                  type="button"
                  aria-current={i === at ? "true" : undefined}
                  aria-label={`Show the frame ${beforeLabel(frames.items[i]?.msBefore ?? 0)}`}
                  onClick={() => setChosen(i)}
                  className={`block h-16 w-9 overflow-hidden rounded border ${i === at ? "ring-2 ring-primary" : "opacity-80 hover:opacity-100"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- a data URL thumbnail */}
                  <img src={u} alt="" className="size-full object-cover" />
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
    </figure>
  );
}
