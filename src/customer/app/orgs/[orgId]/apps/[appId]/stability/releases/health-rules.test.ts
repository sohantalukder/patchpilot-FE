import { describe, expect, it } from "vitest";

import { freeRate, lengthText, medianRate, pointsText, rateText, sortReleases, stageLabel, viewFromUrl, viewToUrl } from "./health-rules";

describe("release health rules", () => {
  it("words stages", () => {
    expect(stageLabel("adopted")).toEqual({ label: "Adopted", tone: "success" });
    expect(stageLabel("replaced").label).toBe("Replaced");
    expect(stageLabel("low_adoption").label).toBe("Low adoption");
  });

  it("computes and writes rates and their differences", () => {
    expect(freeRate(1000n, 6n)).toBeCloseTo(99.4);
    expect(freeRate(0n, 0n)).toBeUndefined();
    expect(rateText(99.4)).toBe("99.40%");
    expect(rateText(undefined)).toBe("—");
    expect(pointsText(99.42, 98.1)).toBe("+1.32 pts");
    expect(pointsText(97, 98.5)).toBe("−1.50 pts");
    expect(pointsText(undefined, 98)).toBe("");
  });

  it("finds the median crash-free rate", () => {
    expect(medianRate([{ sessions: 100n, crashed: 1n }, { sessions: 100n, crashed: 3n }, { sessions: 0n, crashed: 0n }])).toBe(98);
    expect(medianRate([{ sessions: 100n, crashed: 2n }])).toBe(98);
    expect(medianRate([])).toBeUndefined();
  });

  it("words session lengths", () => {
    expect([42_000, 220_000, 3_900_000].map(lengthText)).toEqual(["42s", "3m 40s", "1h 05m"]);
  });

  it("keeps the view in the URL, defaults left out", () => {
    expect(viewFromUrl("")).toEqual({ days: 14, platform: "", channel: "", sort: "version" });
    expect(viewFromUrl("?days=5&platform=web&sort=evil")).toEqual({ days: 14, platform: "", channel: "", sort: "version" });
    const v = { days: 30, platform: "ios", channel: "production", sort: "adoption" as const };
    expect(viewFromUrl(viewToUrl("?x=1", v))).toEqual(v);
    expect(viewToUrl("", viewFromUrl(""))).toBe("");
  });

  it("sorts releases", () => {
    const list = [
      { v: "4.3.0", adoption: 0.6, sessions: 100n, crashed: 5n },
      { v: "4.2.0", adoption: 0.3, sessions: 900n, crashed: 1n },
    ];
    expect(sortReleases(list, "version").map((r) => r.v)).toEqual(["4.3.0", "4.2.0"]);
    expect(sortReleases(list, "sessions").map((r) => r.v)).toEqual(["4.2.0", "4.3.0"]);
    expect(sortReleases(list, "crashFree").map((r) => r.v)).toEqual(["4.2.0", "4.3.0"]);
    expect(sortReleases(list, "adoption").map((r) => r.v)).toEqual(["4.3.0", "4.2.0"]);
  });
});
