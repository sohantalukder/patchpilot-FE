import { Platform } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { adoption, reasonLines, reasonTotals, shareLines, sharesOn, updatesOn, type Sources } from "./breakdown-rules";

const days = ["2026-12-24", "2026-12-25", "2026-12-26"];
const src = (over: Partial<Sources>): Sources => ({ usage: [], dims: [], runtimes: [], runtimePoints: [], ...over }) as Sources;

describe("breakdown rules", () => {
  it("lists every value on the last day with reports, OS versions per platform and missing values as Not reported", () => {
    const dims = [
      { day: "2026-12-25", platform: Platform.ANDROID, dimension: "os", value: "14", installations: 9 },
      { day: "2026-12-26", platform: Platform.ANDROID, dimension: "os", value: "15", installations: 5 },
      { day: "2026-12-26", platform: Platform.IOS, dimension: "os", value: "18.2", installations: 7 },
      { day: "2026-12-26", platform: Platform.IOS, dimension: "os", value: "", installations: 1 },
      { day: "2026-12-26", platform: Platform.IOS, dimension: "sdk", value: "0.2.0", installations: 7 },
    ] as never;
    expect(sharesOn("os", src({ dims }), days)).toEqual({
      day: "2026-12-26",
      rows: [
        { key: "iOS 18.2", label: "iOS 18.2", installations: 7 },
        { key: "Android 15", label: "Android 15", installations: 5 },
        { key: "", label: "Not reported", installations: 1 },
      ],
    });
    expect(sharesOn("sdk", src({ dims }), days).rows).toEqual([{ key: "0.2.0", label: "SDK 0.2.0", installations: 7 }]);
    expect(sharesOn("channel", src({ dims }), days)).toEqual({ day: undefined, rows: [] });
    const countries = [{ day: "2026-12-26", platform: Platform.ANDROID, dimension: "country", value: "BD", installations: 4 }] as never;
    expect(sharesOn("country", src({ dims: countries }), days).rows).toEqual([{ key: "BD", label: "Bangladesh", installations: 4 }]);
  });

  it("lists app versions per platform and leaves out installations that don't send one", () => {
    const dims = [
      { day: "2026-12-26", platform: Platform.ANDROID, dimension: "app_version", value: "1.0.0", installations: 3 },
      { day: "2026-12-26", platform: Platform.IOS, dimension: "app_version", value: "1.0.0", installations: 2 },
      { day: "2026-12-26", platform: Platform.IOS, dimension: "app_version", value: "", installations: 9 },
    ] as never;
    expect(sharesOn("app_version", src({ dims }), days).rows).toEqual([
      { key: "Android 1.0.0", label: "Android 1.0.0", installations: 3 },
      { key: "iOS 1.0.0", label: "iOS 1.0.0", installations: 2 },
    ]);
    expect(sharesOn("app_version", src({ dims: [dims[2]] as never }), days)).toEqual({ day: undefined, rows: [] });
  });

  it("draws the largest values over the range and adds up the rest as Other", () => {
    const usage = [
      { day: "2026-12-24", platform: Platform.ANDROID, updateId: "", installations: 10 },
      { day: "2026-12-26", platform: Platform.IOS, updateId: "", installations: 4 },
    ] as never;
    expect(shareLines("platform", src({ usage }), days, 1)).toEqual([
      { key: "Android", label: "Android", values: [10, 0, 0] },
      { key: "other", label: "Other", values: [0, 0, 4] },
    ]);
  });

  it("splits by native build with the build's label", () => {
    const runtimes = [{ id: "r1", platform: Platform.IOS, frameworkVersion: "0.79.2", versions: [] }] as never;
    const runtimePoints = [{ day: "2026-12-26", runtimeId: "r1", installations: 3 }] as never;
    expect(sharesOn("build", src({ runtimes, runtimePoints }), days).rows).toEqual([{ key: "r1", label: "iOS · No store release recorded · React Native 0.79.2", installations: 3 }]);
  });

  it("names failure reasons in words and keeps each kind apart", () => {
    const errors = [
      { day: "2026-12-25", platform: Platform.ANDROID, kind: "download_failed", error: "network", installations: 3 },
      { day: "2026-12-26", platform: Platform.IOS, kind: "download_failed", error: "network", installations: 2 },
      { day: "2026-12-26", platform: Platform.IOS, kind: "rolled_back", error: "unhealthy", installations: 1 },
      { day: "2026-12-20", platform: Platform.IOS, kind: "rolled_back", error: "files_changed", installations: 9 },
    ] as never;
    expect(reasonTotals(errors, days)).toEqual([
      { key: "download_failed.network", kind: "download_failed", label: "No network", installations: 5 },
      { key: "rolled_back.unhealthy", kind: "rolled_back", label: "Crashed before confirming", installations: 1 },
    ]);
    expect(reasonLines(errors, days, 1)).toEqual([
      { key: "download_failed.network", label: "No network", values: [0, 3, 2] },
      { key: "other", label: "Other reasons", values: [0, 0, 1] },
    ]);
  });

  it("turns update lines into shares of each day's active installations and lists every update on the last day", () => {
    const usage = [
      { day: "2026-12-25", platform: Platform.ANDROID, updateId: "u1", installations: 1 },
      { day: "2026-12-25", platform: Platform.ANDROID, updateId: "", installations: 2 },
      { day: "2026-12-26", platform: Platform.ANDROID, updateId: "u1", installations: 3 },
    ] as never;
    expect(adoption(usage, days, [{ key: "u1", label: "Update #1", values: [0, 1, 3] }])).toEqual([{ key: "u1", label: "Update #1", values: [undefined, 33.3, 100] }]);
    expect(updatesOn(usage, days.slice(0, 2), (id) => (id === "u1" ? 1 : undefined))).toEqual({
      day: "2026-12-25",
      rows: [
        { key: "store", label: "Store build", installations: 2 },
        { key: "u1", label: "Update #1", installations: 1 },
      ],
      total: 3,
    });
  });
});
