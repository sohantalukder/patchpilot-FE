import { Platform, type StoreRelease } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { buildAction, initialForm } from "./action-input";

const play = { platform: Platform.ANDROID, track: "production", build: "45+46", version: "1.2.0", rolloutFraction: 0.1 } as StoreRelease;
const ios = { platform: Platform.IOS, track: "testflight", build: "45", version: "1.2.0", rolloutFraction: 0 } as StoreRelease;
const form = { percent: "", priority: "", phased: true };

describe("buildAction", () => {
  it("rolls a Play release out to a new share", () => {
    expect(buildAction(play, "rollout", { ...form, percent: "50" })).toEqual({
      action: expect.objectContaining({ op: "rollout", track: "production", versionCodes: [45n, 46n], userFraction: 0.5, appVersion: "1.2.0", hasInAppUpdatePriority: false }),
    });
    expect(buildAction(play, "rollout", { ...form, percent: "100" })).toEqual({ error: "Use Complete rollout to reach everyone." });
    expect(buildAction(play, "rollout", { ...form, percent: "abc" })).toEqual({ error: "Enter a percentage such as 5 or 0.5." });
  });

  it("pauses at the current share and completes without one", () => {
    expect(buildAction(play, "halt", form)).toEqual({ action: expect.objectContaining({ op: "halt", userFraction: 0.1 }) });
    expect(buildAction(play, "complete", form)).toEqual({ action: expect.objectContaining({ op: "complete", userFraction: 0 }) });
  });

  it("promotes to production, staged or for everyone, with an optional priority", () => {
    const testing = { ...play, track: "internal", rolloutFraction: 0 };
    expect(buildAction(testing, "promote", { ...form, priority: "3" })).toEqual({
      action: expect.objectContaining({ op: "promote", track: "production", userFraction: 0, hasInAppUpdatePriority: true, inAppUpdatePriority: 3 }),
    });
    expect(buildAction(testing, "promote", { ...form, percent: "10" })).toEqual({ action: expect.objectContaining({ userFraction: 0.1, hasInAppUpdatePriority: false }) });
  });

  it("submits an iOS build with or without a phased release", () => {
    expect(buildAction(ios, "submit", form)).toEqual({ action: expect.objectContaining({ op: "submit", appVersion: "1.2.0", build: "45", phased: true, track: "", versionCodes: [] }) });
    expect(buildAction({ ...ios, track: "app_store" }, "halt", form)).toEqual({ action: expect.objectContaining({ op: "halt", build: "", phased: false }) });
  });

  it("starts the share field at the release's current share", () => {
    expect(initialForm(play, "rollout").percent).toBe("10");
    expect(initialForm(play, "promote").percent).toBe("");
  });
});
