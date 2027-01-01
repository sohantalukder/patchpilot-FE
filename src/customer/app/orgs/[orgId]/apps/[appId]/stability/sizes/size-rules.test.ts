import { describe, expect, it } from "vitest";

import { buildName, compareCategories, deltaText, previousOf, sizeText } from "./size-rules";

const build = (over: object) => ({ platform: "android", appVersion: "4.2.0", appBuild: "412", prevVersion: "", prevBuild: "", categories: [], ...over }) as never;

describe("size rules", () => {
  it("reads sizes and changes in decimal units", () => {
    expect(sizeText(43_300_000)).toBe("43.3 MB");
    expect(sizeText(512_000)).toBe("512 KB");
    expect(sizeText(900)).toBe("900 B");
    expect(sizeText(2_500_000_000n)).toBe("2.50 GB");
    expect(deltaText(41_500_000, 40_000_000)).toBe("+1.5 MB");
    expect(deltaText(40_000_000, 40_300_000)).toBe("−300 KB");
    expect(deltaText(5, 5)).toBe("0");
    expect(deltaText(5, -1)).toBe("");
  });

  it("finds the previous build and compares categories", () => {
    const prev = build({ appVersion: "4.1.0", appBuild: "411", categories: [{ name: "Code", download: 100n }] });
    const now = build({ prevVersion: "4.1.0", prevBuild: "411", categories: [{ name: "Code", download: 150n }, { name: "Assets", download: 10n }] });
    expect(buildName(now)).toBe("4.2.0 (412)");
    expect(previousOf([now, prev], now)).toBe(prev);
    expect(compareCategories(now, prev).map((c) => c.prev)).toEqual([100, 0]);
    expect(compareCategories(now, undefined).map((c) => c.prev)).toEqual([-1, -1]);
  });
});
