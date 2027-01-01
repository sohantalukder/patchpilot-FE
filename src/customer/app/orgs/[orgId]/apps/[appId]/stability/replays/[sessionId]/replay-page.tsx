"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { rpcCode } from "@patchpilot/api/errors";
import { useQuery } from "@tanstack/react-query";
import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { api } from "../../../../../../../api";
import { routes } from "../../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../../session";
import { orgKeys } from "../../../../../queries";
import { DeviceText } from "../../device-text";
import { dataUrl } from "../../issues/[number]/screenshot-panel";
import { MonitoringLoadState } from "../../monitoring-load-state";
import { StabilityNav } from "../../stability-nav";
import { clock, errorMarks, flattenFrames, frameAt, frameDelay } from "../replay-rules";

/**
 * A recorded session (ADR-0056): its masked frames in order with play, pause and a scrubber, the session's errors
 * marked on the timeline and listed with their issues. Frames are fetched a segment at a time, as bytes inside an RPC
 * answer; each fetch needs the sensitive-data permission and is audited.
 */
export function ReplayPage({ orgId, appId, sessionId, at }: { orgId: string; appId: string; sessionId: string; at?: number }) {
  const replay = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "replay", sessionId],
    queryFn: () => api.monitoring.getReplay({ organizationId: orgId, appId, sessionId }),
    retry: (n, e) => rpcCode(e) !== "not_found" && n < 2,
  });
  useEndSessionOnUnauthenticated(replay.error);
  const frames = useMemo(() => flattenFrames(replay.data?.segments ?? []), [replay.data]);
  const marks = useMemo(() => errorMarks(replay.data?.errors ?? [], frames), [replay.data, frames]);
  const [pos, setPos] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const i = pos ?? (at !== undefined ? frameAt(frames, at) : 0);
  const current = frames[i];
  const jpegs = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "replay-frames", current?.segmentId],
    queryFn: () => api.monitoring.getReplayFrames({ organizationId: orgId, appId, id: current!.segmentId }),
    enabled: current !== undefined,
    staleTime: Infinity,
  });
  const jpeg = current ? jpegs.data?.jpegs[current.index] : undefined;
  const url = useMemo(() => (jpeg ? dataUrl(jpeg) : undefined), [jpeg]);

  const atEnd = i >= frames.length - 1;
  const running = playing && !atEnd;
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setPos(i + 1), frameDelay(frames, i));
    return () => clearTimeout(t);
  }, [running, i, frames]);

  const header = (
    <PageHeader
      title="Session replay"
      description={
        <Link href={routes.appReplays(orgId, appId)} className="underline-offset-4 hover:underline">
          ← All replays
        </Link>
      }
      actions={<StabilityNav orgId={orgId} appId={appId} current="replays" />}
    />
  );
  if (replay.isPending) return <div className="space-y-6">{header}<Loading label="Loading the replay…" /></div>;
  if (replay.isError && rpcCode(replay.error) === "not_found") {
    return (
      <div className="space-y-6">
        {header}
        <EmptyState title="This session wasn't recorded.">
          <p>Only sessions drawn under the app&apos;s replay rate are recorded, and replays are kept 14 days.</p>
        </EmptyState>
      </div>
    );
  }
  if (replay.isError) {
    return (
      <div className="space-y-6">
        {header}
        <MonitoringLoadState error={replay.error} what="this replay" missing="App not found." onRetry={() => void replay.refetch()} retrying={replay.isFetching} />
      </div>
    );
  }
  const start = frames[0]?.at ?? 0;
  const end = frames[frames.length - 1]?.at ?? 0;
  return (
    <div className="space-y-6">
      {header}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <figure className="space-y-3">
          <div className="relative mx-auto aspect-[9/19.5] w-full max-w-[22rem] overflow-hidden rounded-xl border bg-muted">
            {url ? (
              // eslint-disable-next-line @next/next/no-img-element -- a data URL of bytes from the API, nothing for next/image to optimize
              <img src={url} alt="The app's screen at this moment of the session, with text, inputs and images masked" className="size-full object-contain" />
            ) : jpegs.isError ? (
              <p role="alert" className="p-4 text-sm text-destructive">
                These frames couldn&apos;t be loaded.{" "}
                <button type="button" className="underline underline-offset-4" onClick={() => void jpegs.refetch()}>
                  Try again
                </button>
              </p>
            ) : (
              <span className="sr-only">Loading frame…</span>
            )}
          </div>
          <figcaption className="space-y-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className={buttonClass.secondary}
                onClick={() => {
                  if (!running && atEnd) setPos(0);
                  setPlaying(!running);
                }}
                aria-label={running ? "Pause" : "Play"}
              >
                {running ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
              </button>
              <span className="font-mono text-[13px] tabular-nums">
                {clock((current?.at ?? start) - start)} / {clock(end - start)}
              </span>
            </div>
            <div className="relative">
              <input
                type="range"
                min={0}
                max={Math.max(0, frames.length - 1)}
                value={i}
                onChange={(e) => {
                  setPlaying(false);
                  setPos(Number(e.target.value));
                }}
                aria-label="Position in the session"
                aria-valuetext={clock((current?.at ?? start) - start)}
                className="w-full accent-primary"
              />
              {marks.map((m) => (
                <span key={`${m.error.number}-${m.at}`} aria-hidden className="pointer-events-none absolute -top-1 h-2 w-0.5 rounded bg-destructive" style={{ left: `${m.left}%` }} />
              ))}
            </div>
          </figcaption>
        </figure>
        <section aria-label="Errors in this session" className="min-w-0 space-y-2">
          <h2 className="text-sm font-semibold">Errors in this session</h2>
          {marks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No error happened while this session was recorded.</p>
          ) : (
            <ul className="divide-y rounded-md border bg-card">
              {marks.map((m) => (
                <li key={`${m.error.number}-${m.at}`} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
                  <button
                    type="button"
                    className="font-mono text-[13px] tabular-nums underline-offset-4 hover:underline"
                    onClick={() => {
                      setPlaying(false);
                      setPos(frameAt(frames, m.at));
                    }}
                  >
                    {clock(m.at - start)}
                  </button>
                  <Link href={routes.appIssue(orgId, appId, m.error.number)} className="min-w-0 flex-1 truncate underline-offset-4 hover:underline">
                    <DeviceText>{`#${m.error.number} ${m.error.type}`}</DeviceText>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
