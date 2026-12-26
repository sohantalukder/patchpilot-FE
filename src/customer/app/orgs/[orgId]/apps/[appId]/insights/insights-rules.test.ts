import { Platform, type Plan, type UsagePoint } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { activeOn, activePerDay, byUpdate, changeOf, daysOf, deliveryTotals, lastPeriod, newIn, previousOf, reachAt, reachPerDay, requestDays, unlockingPlan, versionsInUse } from "./insights-rules";

const u = (day: string, updateId: string, installations: number, platform = Platform.ANDROID) => ({ day, updateId, installations, platform }) as UsagePoint;

describe("insights rules", () => {
  it("lays out a period, the one before it, and how far back to read", () => {
    const p = lastPeriod(7, "2026-12-26");
    expect(p).toEqual({ start: "2026-12-20", end: "2026-12-26" });
    expect(previousOf(p)).toEqual({ start: "2026-12-13", end: "2026-12-19" });
    expect(daysOf(p)).toHaveLength(7);
    expect(requestDays(p, false, "2026-12-26")).toBe(7);
    expect(requestDays(p, true, "2026-12-26")).toBe(14);
    expect(requestDays(lastPeriod(365, "2026-12-26"), true, "2026-12-26")).toBe(730);
  });

  it("names the cheapest purchasable plan that keeps a range", () => {
    const plans = [
      { name: "Business", retentionDays: 365, priceCents: 9900, purchasable: true },
      { name: "Pro", retentionDays: 90, priceCents: 2900, purchasable: true },
      { name: "Legacy", retentionDays: 400, priceCents: 100, purchasable: false },
    ] as Plan[];
    expect(unlockingPlan(90, plans)).toBe("Pro");
    expect(unlockingPlan(365, plans)).toBe("Business");
    expect(unlockingPlan(1000, plans)).toBeUndefined();
  });

  it("splits installations by platform and by update, folding the rest into Other", () => {
    const days = ["2026-12-25", "2026-12-26"];
    const pts = [u(days[0]!, "", 5), u(days[1]!, "a", 9), u(days[1]!, "b", 7, Platform.IOS), u(days[1]!, "c", 3), u(days[1]!, "d", 1), u(days[1]!, "", 2)];
    expect(activePerDay(pts, days)).toEqual([5, 22]);
    expect(activeOn(pts, days, Platform.IOS)).toEqual([0, 7]);
    const lines = byUpdate(pts, days, (id) => ({ a: 3, b: 2, c: 1 })[id]);
    expect(lines.map((l) => `${l.label}:${l.values.join("/")}`)).toEqual(["Update #3:0/9", "Update #2:0/7", "Update #1:0/3", "Store build:5/2", "Other updates:0/1"]);
  });

  it("adds up delivery in a period and compares two numbers", () => {
    const d = [
      { day: "2026-12-19", downloaded: 50, downloadFailed: 5, started: 40, healthy: 38, rolledBack: 2 },
      { day: "2026-12-20", downloaded: 10, downloadFailed: 1, started: 9, healthy: 9, rolledBack: 0 },
    ] as never;
    expect(deliveryTotals(d, { start: "2026-12-20", end: "2026-12-26" })).toEqual({ downloaded: 10, failed: 1, started: 9, rolledBack: 0 });
    expect(changeOf(110, 100)).toBe(10);
    expect(changeOf(5, 0)).toBeUndefined();
  });

  it("labels versions in use on the latest reported day", () => {
    const runtimes = [{ id: "r1", platform: Platform.ANDROID, frameworkVersion: "0.79.2", versions: ["4.2.0", "4.1.9"] }] as never;
    const points = [{ day: "2026-12-25", runtimeId: "r1", installations: 4 }, { day: "2026-12-26", runtimeId: "r1", installations: 6 }] as never;
    expect(versionsInUse(runtimes, points, { start: "2026-12-20", end: "2026-12-26" })).toEqual({
      day: "2026-12-26",
      rows: [{ key: "r1", label: "4.2.0, 4.1.9 · React Native 0.79.2", platform: "Android", installations: 6 }],
    });
  });

  it("reads weekly, monthly and new installations from the reach rows", () => {
    const reach = [
      { day: "2026-12-24", active7d: 10, active28d: 30, newInstallations: 2 },
      { day: "2026-12-26", active7d: 12, active28d: 31, newInstallations: 3 },
    ] as never;
    const p = { start: "2026-12-24", end: "2026-12-26" };
    expect(reachPerDay(reach, daysOf(p), "weekly")).toEqual([10, 0, 12]);
    expect(reachAt(reach, p)).toMatchObject({ day: "2026-12-26", active28d: 31 });
    expect(reachAt(reach, { start: "2026-12-20", end: "2026-12-23" })).toBeUndefined();
    expect(newIn(reach, p)).toBe(5);
  });
});
