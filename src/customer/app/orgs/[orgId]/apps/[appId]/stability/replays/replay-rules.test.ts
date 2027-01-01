import { timestampFromMs } from "@bufbuild/protobuf/wkt";
import { describe, expect, it } from "vitest";

import { clock, errorMarks, flattenFrames, frameAt, frameDelay } from "./replay-rules";

const seg = (id: string, segment: number, endMs: number, frameTimes: number[]) => ({ id, segment, time: timestampFromMs(endMs), frameTimes }) as never;

describe("replay rules", () => {
  const frames = flattenFrames([seg("b", 1, 60_000, [29_000, 0]), seg("a", 0, 30_000, [29_000, 15_000, 500])]);

  it("puts every segment's frames on one timeline", () => {
    expect(frames.map((f) => [f.segmentId, f.index, f.at])).toEqual([
      ["a", 0, 1_000],
      ["a", 1, 15_000],
      ["a", 2, 29_500],
      ["b", 0, 31_000],
      ["b", 1, 60_000],
    ]);
    expect(frameAt(frames, 20_000)).toBe(1);
    expect(frameAt(frames, 0)).toBe(0);
    expect(frameDelay(frames, 2)).toBe(1_500);
    expect(frameDelay(frames, 3)).toBe(2_000);
    expect(frameDelay(frames, 4)).toBe(1_000);
  });

  it("reads clock times and places errors on the timeline", () => {
    expect(clock(7_400)).toBe("0:07");
    expect(clock(220_000)).toBe("3:40");
    expect(clock(3_725_000)).toBe("1:02:05");
    const marks = errorMarks([{ time: timestampFromMs(30_500), number: 8, type: "X" }, { time: timestampFromMs(500_000), number: 9, type: "Y" }] as never, frames);
    expect(marks.map((m) => [m.error.number, Math.round(m.left)])).toEqual([[8, 50]]);
  });
});
