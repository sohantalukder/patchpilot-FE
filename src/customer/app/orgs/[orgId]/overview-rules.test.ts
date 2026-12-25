import { DeploymentState, DeploymentTrack, Platform, type App, type Deployment } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { channelChips, compact, liveChannels, nearQuota, visibleApps } from "./overview-rules";

const app = (id: string, name: string, platforms: Platform[], seconds: number) =>
  ({ id, name, slug: name.toLowerCase(), platforms: platforms.map((platform) => ({ platform })), createTime: { seconds: BigInt(seconds) } }) as unknown as App;
const apps = [app("a", "Beta", [Platform.ANDROID], 1), app("b", "Alpha", [Platform.IOS], 3), app("c", "Gamma", [Platform.ANDROID, Platform.IOS], 2)];

describe("org overview rules", () => {
  it("filters by search and platform and sorts", () => {
    expect(visibleApps(apps, "", "all", "name", new Map()).map((a) => a.name)).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(visibleApps(apps, "", "android", "newest", new Map()).map((a) => a.name)).toEqual(["Gamma", "Beta"]);
    expect(visibleApps(apps, "GAM", "all", "name", new Map()).map((a) => a.name)).toEqual(["Gamma"]);
    expect(visibleApps(apps, "", "all", "activations", new Map([["c", 9n], ["a", 2n]])).map((a) => a.name)).toEqual(["Gamma", "Beta", "Alpha"]);
  });

  it("lists live and paused channels, production first", () => {
    const dep = (channel: string, platform: Platform, state: DeploymentState, bp = 10000) =>
      ({ id: `${channel}-${state}`, channel, platform, state, updateId: `u-${channel}`, currentBasisPoints: bp }) as unknown as Deployment;
    const lines = liveChannels([
      dep("staging", Platform.ANDROID, DeploymentState.ACTIVE),
      dep("production", Platform.IOS, DeploymentState.PAUSED, 2500),
      dep("production", Platform.ANDROID, DeploymentState.SUPERSEDED),
    ]);
    expect(lines.map((l) => `${l.channel}:${l.paused}:${l.basisPoints}`)).toEqual(["production:true:2500", "staging:false:10000"]);
  });

  it("leaves live data deployments out, so only code updates light the live dot and chips", () => {
    const data = { id: "d", channel: "production", platform: Platform.ANDROID, state: DeploymentState.ACTIVE, track: DeploymentTrack.DATA, currentBasisPoints: 5000 } as unknown as Deployment;
    expect(liveChannels([data])).toEqual([]);
    expect(channelChips([data])).toEqual([]);
  });

  it("folds deployments into one chip per channel", () => {
    const dep = (id: string, channel: string, platform: Platform, state: DeploymentState, bp: number) =>
      ({ id, channel, platform, state, updateId: "u", currentBasisPoints: bp }) as unknown as Deployment;
    const chips = channelChips([
      dep("1", "staging", Platform.ANDROID, DeploymentState.ACTIVE, 10000),
      dep("2", "staging", Platform.ANDROID, DeploymentState.ACTIVE, 5000),
      dep("3", "production", Platform.IOS, DeploymentState.PAUSED, 2500),
      dep("4", "production", Platform.ANDROID, DeploymentState.ACTIVE, 1000),
    ]);
    expect(chips).toEqual([
      { channel: "production", platforms: [Platform.ANDROID, Platform.IOS], basisPoints: 1000, paused: false },
      { channel: "staging", platforms: [Platform.ANDROID], basisPoints: 10000, paused: false },
    ]);
  });

  it("warns from 80% of the activations until the limit is passed", () => {
    expect(nearQuota(3999, 5000, false)).toBe(false);
    expect(nearQuota(4000, 5000, false)).toBe(true);
    expect(nearQuota(5200, 5000, true)).toBe(false);
    expect(nearQuota(0, 0, false)).toBe(false);
  });

  it("writes compact numbers", () => {
    expect(compact(51600)).toBe("51.6K");
    expect(compact(16n)).toBe("16");
  });
});
