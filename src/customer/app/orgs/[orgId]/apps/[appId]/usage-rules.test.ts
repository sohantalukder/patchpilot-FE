import { Platform, type FunnelPoint, type UsagePoint } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { dailyTotals, funnelTotals, latestDay, rateLabel } from "./usage-rules";

const point = (day: string, platform: Platform, updateId: string, installations: number) => ({ day, platform, updateId, installations }) as UsagePoint;

describe("dailyTotals", () => {
  it("adds platforms and updates per day and fills missing days with 0", () => {
    const pts = [point("2026-12-24", Platform.ANDROID, "", 3), point("2026-12-24", Platform.IOS, "u1", 2), point("2026-12-25", Platform.ANDROID, "u1", 4)];
    expect(dailyTotals(pts, 3, new Date("2026-12-25T12:00:00Z"))).toEqual([
      { day: "2026-12-23", value: 0 },
      { day: "2026-12-24", value: 5 },
      { day: "2026-12-25", value: 4 },
    ]);
  });
});

describe("latestDay", () => {
  it("summarizes the most recent reported day by platform and update", () => {
    const pts = [
      point("2026-12-24", Platform.ANDROID, "", 9),
      point("2026-12-25", Platform.ANDROID, "u1", 4),
      point("2026-12-25", Platform.IOS, "u1", 1),
      point("2026-12-25", Platform.ANDROID, "", 2),
    ];
    expect(latestDay(pts)).toEqual({
      day: "2026-12-25",
      total: 7,
      android: 6,
      ios: 1,
      updates: [
        { updateId: "u1", installations: 5 },
        { updateId: "", installations: 2 },
      ],
    });
  });

  it("is undefined without reports", () => {
    expect(latestDay([])).toBeUndefined();
  });
});

describe("funnelTotals and rateLabel", () => {
  it("sums every day and platform", () => {
    const f = funnelTotals([
      { downloaded: 2, downloadFailed: 1, started: 2, healthy: 1, rolledBack: 1 },
      { downloaded: 1, downloadFailed: 0, started: 1, healthy: 1, rolledBack: 0 },
    ] as FunnelPoint[]);
    expect(f).toEqual({ downloaded: 3, downloadFailed: 1, started: 3, healthy: 2, rolledBack: 1 });
  });

  it("shows a rate only from the minimum sample", () => {
    expect(rateLabel(10, 499, 500)).toBeUndefined();
    expect(rateLabel(11, 1000, 500)).toBe("1.1%");
    expect(rateLabel(0, 0, 0)).toBeUndefined();
  });
});
