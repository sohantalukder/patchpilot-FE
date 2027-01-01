import type { ProfileFrame, ProfileSample } from "@patchpilot/api/customer";

/** One bar of a flame graph: a frame at a depth (0 is the outermost caller), from `start` for `width` milliseconds. */
export type FlameBar = { name: string; inApp: boolean; depth: number; start: number; width: number };

/**
 * A profile as a flame graph (ADR-0058 §4): time left to right, callers above callees. Each sample stands until the
 * next, at most 100 ms (the last for 10 ms); consecutive samples that share a caller chain merge into one bar.
 */
export function flameBars(frames: ProfileFrame[], samples: ProfileSample[]): FlameBar[] {
  const bars: FlameBar[] = [];
  const open: FlameBar[] = [];
  samples.forEach((s, i) => {
    const dt = i + 1 < samples.length ? Math.min(100, samples[i + 1]!.t - s.t) : 10;
    const chain = [...s.stack].reverse();
    chain.forEach((idx, depth) => {
      const f = frames[idx];
      const name = f?.function ?? "?";
      const prev = open[depth];
      if (prev && prev.name === name && prev.start + prev.width === s.t && open.slice(0, depth).every((o, d) => o.name === (frames[chain[d]!]?.function ?? "?"))) {
        prev.width += dt;
      } else {
        const bar = { name, inApp: f?.inApp ?? false, depth, start: s.t, width: dt };
        bars.push(bar);
        open[depth] = bar;
      }
    });
    open.length = chain.length;
  });
  return bars;
}

/** The deepest a flame graph goes, for its height. */
export function flameDepth(bars: FlameBar[]): number {
  return bars.reduce((d, b) => Math.max(d, b.depth + 1), 0);
}
