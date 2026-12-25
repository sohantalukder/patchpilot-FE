import { DeploymentState, DeploymentTrack, Platform, type App, type Deployment } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { channelRows } from "./channel-rows";

const app = {
  channels: [{ name: "staging", protected: false }, { name: "production", protected: true }],
  platforms: [{ platform: Platform.ANDROID }, { platform: Platform.IOS }],
} as unknown as App;
const dep = (id: string, channel: string, platform: Platform, state: DeploymentState, s: number) =>
  ({ id, channel, platform, state, createTime: { seconds: BigInt(s) } }) as unknown as Deployment;

describe("channelRows", () => {
  it("lists every channel and platform, production first, with the update that is live and what waits (data deployments aside)", () => {
    const rows = channelRows(app, [
      dep("old", "production", Platform.ANDROID, DeploymentState.ACTIVE, 1),
      dep("new", "production", Platform.ANDROID, DeploymentState.ACTIVE, 2),
      dep("p", "staging", Platform.IOS, DeploymentState.PAUSED, 1),
      dep("w", "production", Platform.IOS, DeploymentState.AWAITING_APPROVAL, 3),
      dep("gone", "staging", Platform.ANDROID, DeploymentState.WITHDRAWN, 4),
      { ...dep("data", "staging", Platform.ANDROID, DeploymentState.ACTIVE, 5), track: DeploymentTrack.DATA },
    ]);
    expect(rows.map((r) => [r.channel, r.platform, r.protected, r.live?.id, r.waiting?.id])).toEqual([
      ["production", Platform.ANDROID, true, "new", undefined],
      ["production", Platform.IOS, true, undefined, "w"],
      ["staging", Platform.ANDROID, false, undefined, undefined],
      ["staging", Platform.IOS, false, "p", undefined],
    ]);
  });
});
