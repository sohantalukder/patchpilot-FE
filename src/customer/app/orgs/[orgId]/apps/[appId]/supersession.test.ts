import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { DeploymentState, DeploymentTrack, Platform, type Deployment } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { supersession } from "./supersession";

const dep = (id: string, day: number, state: DeploymentState, channel = "production") =>
  ({ id, channel, platform: Platform.ANDROID, state, createTime: timestampFromDate(new Date(2026, 11, day)) }) as Deployment;

describe("supersession", () => {
  const old = dep("d1", 1, DeploymentState.SUPERSEDED);
  const rejected = dep("d2", 2, DeploymentState.REJECTED);
  const staging = dep("d3", 3, DeploymentState.ACTIVE, "staging");
  const live = dep("d4", 4, DeploymentState.ACTIVE);
  const all = [old, rejected, staging, live];

  it("links a live deployment to the one it replaced on the same channel", () => {
    expect(supersession(all, live).supersedes?.id).toBe("d1");
    expect(supersession(all, live).supersededBy).toBeUndefined();
  });

  it("links a superseded deployment to its replacement, skipping rejected and other channels", () => {
    expect(supersession(all, old).supersededBy?.id).toBe("d4");
    expect(supersession(all, old).supersedes).toBeUndefined();
  });

  it("never chains a data deployment to an update on the same channel", () => {
    const data = { ...dep("d5", 5, DeploymentState.ACTIVE), track: DeploymentTrack.DATA, schema: { name: "app-config", major: 1 } } as Deployment;
    expect(supersession([...all, data], data).supersedes).toBeUndefined();
    expect(supersession([...all, data], live).supersededBy).toBeUndefined();
  });

  it("gives a rejected deployment no chain", () => {
    expect(supersession(all, rejected)).toEqual({ supersedes: undefined, supersededBy: undefined });
  });
});
