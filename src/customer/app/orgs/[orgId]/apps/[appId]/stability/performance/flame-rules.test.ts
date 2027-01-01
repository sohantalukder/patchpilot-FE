import { describe, expect, it } from "vitest";

import { flameBars, flameDepth } from "./flame-rules";

const frames = [{ function: "Main.run" }, { function: "View.draw" }, { function: "Cart.bind", inApp: true }] as never[];

describe("flame rules", () => {
  it("merges consecutive samples that share a caller chain", () => {
    const bars = flameBars(frames, [
      { t: 0, stack: [1, 0] },
      { t: 10, stack: [1, 0] },
      { t: 20, stack: [2, 0] },
      { t: 30, stack: [0] },
    ] as never[]);
    expect(bars.map((b) => [b.name, b.depth, b.start, b.width])).toEqual([
      ["Main.run", 0, 0, 40],
      ["View.draw", 1, 0, 20],
      ["Cart.bind", 1, 20, 10],
    ]);
    expect(flameDepth(bars)).toBe(2);
    expect(bars[2]!.inApp).toBe(true);
  });

  it("caps a sample's time where the sampler fell behind", () => {
    const bars = flameBars(frames, [
      { t: 0, stack: [0] },
      { t: 900, stack: [0] },
    ] as never[]);
    expect(bars).toEqual([{ name: "Main.run", inApp: false, depth: 0, start: 0, width: 100 }, { name: "Main.run", inApp: false, depth: 0, start: 900, width: 10 }]);
  });
});
