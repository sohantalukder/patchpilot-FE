import type { ReplaySegment, SessionError } from "@patchpilot/api/customer";
import { timestampDate, type Timestamp } from "@bufbuild/protobuf/wkt";

/** One frame of a replay: its segment, its place in that segment's bundle, and when it was taken (Unix ms). */
export type ReplayFrame = { segmentId: string; index: number; at: number };

const ms = (t: Timestamp | undefined) => (t ? timestampDate(t).getTime() : 0);

/** Every frame of a session's segments, in time order. */
export function flattenFrames(segments: ReplaySegment[]): ReplayFrame[] {
  const out: ReplayFrame[] = [];
  for (const s of [...segments].sort((a, b) => a.segment - b.segment)) {
    const end = ms(s.time);
    s.frameTimes.forEach((before, index) => out.push({ segmentId: s.id, index, at: end - before }));
  }
  return out.sort((a, b) => a.at - b.at);
}

/** The frame showing at a time: the last one taken at or before it, else the first. */
export function frameAt(frames: ReplayFrame[], at: number): number {
  let found = 0;
  frames.forEach((f, i) => {
    if (f.at <= at) found = i;
  });
  return found;
}

/** How long to show a frame before the next: the real gap, between 0.2 and 2 seconds. */
export function frameDelay(frames: ReplayFrame[], i: number): number {
  const next = frames[i + 1];
  return next ? Math.min(2000, Math.max(200, next.at - frames[i]!.at)) : 1000;
}

/** Seconds as the player shows them: "0:07", "3:40", "1:02:05". */
export function clock(totalMs: number): string {
  const s = Math.max(0, Math.round(totalMs / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

/** The session's errors that fall within the recording, each with its place on the timeline in percent. */
export function errorMarks(errors: SessionError[], frames: ReplayFrame[]): { error: SessionError; at: number; left: number }[] {
  if (frames.length === 0) return [];
  const start = frames[0]!.at;
  const span = Math.max(1, frames[frames.length - 1]!.at - start);
  return errors
    .map((error) => ({ error, at: ms(error.time) }))
    .filter((e) => e.at >= start - 30_000 && e.at <= start + span + 30_000)
    .map((e) => ({ ...e, left: Math.min(100, Math.max(0, ((e.at - start) / span) * 100)) }));
}
