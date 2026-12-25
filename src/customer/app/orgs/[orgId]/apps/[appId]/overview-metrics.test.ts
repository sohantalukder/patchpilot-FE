import { DeploymentState, Platform, type Deployment, type Release, type Update, type UsagePoint } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { coverage, liveDeployments, releaseRows, weekChange } from "./overview-metrics";
import { latestDay } from "./usage-rules";

const pt = (day: string, installations: number, updateId = "") => ({ day, platform: Platform.ANDROID, updateId, installations }) as unknown as UsagePoint;
const dep = (id: string, state: DeploymentState, updateId: string, seconds = 1) => ({ id, state, updateId, createTime: { seconds: BigInt(seconds) } }) as unknown as Deployment;

describe("app overview metrics", () => {
  it("compares the latest day with a week earlier", () => {
    const points = [pt("2026-12-18", 40), pt("2026-12-25", 50)];
    expect(weekChange(points, latestDay(points)!)).toBe(25);
    expect(weekChange([pt("2026-12-25", 50)], latestDay([pt("2026-12-25", 50)])!)).toBeUndefined();
  });

  it("orders what devices can receive and leaves out finished deployments", () => {
    const list = liveDeployments([dep("old", DeploymentState.SUPERSEDED, "u0"), dep("w", DeploymentState.AWAITING_APPROVAL, "u2"), dep("p", DeploymentState.PAUSED, "u1"), dep("a", DeploymentState.ACTIVE, "u1")]);
    expect(list.map((d) => d.id)).toEqual(["a", "p", "w"]);
  });

  it("measures coverage of live updates", () => {
    const latest = latestDay([pt("2026-12-25", 30, "u1"), pt("2026-12-25", 70, "")])!;
    expect(coverage(latest, [dep("a", DeploymentState.ACTIVE, "u1")])).toBe(30);
    expect(coverage(latest, [dep("p", DeploymentState.PAUSED, "u1")])).toBeUndefined();
    expect(coverage(undefined, [dep("a", DeploymentState.ACTIVE, "u1")])).toBeUndefined();
  });

  it("pairs each release with its runtime's newest update", () => {
    const rel = (id: string, runtimeId: string, s: number) => ({ id, runtimeId, createTime: { seconds: BigInt(s) } }) as unknown as Release;
    const upd = (id: string, runtimeId: string, s: number) => ({ id, runtimeId, createTime: { seconds: BigInt(s) } }) as unknown as Update;
    const rows = releaseRows([rel("r1", "rt1", 1), rel("r2", "rt2", 2)], [upd("u1", "rt1", 1), upd("u2", "rt1", 5)]);
    expect(rows.map((r) => [r.release.id, r.latestUpdate?.id, r.updates])).toEqual([["r2", undefined, 0], ["r1", "u2", 2]]);
  });
});
