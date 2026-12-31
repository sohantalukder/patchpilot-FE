import { timestampNow } from "@bufbuild/protobuf/wkt";
import type { StackFrame, TimelineEntry } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { bySession, countLabel, dailyPoints, frameLocation, frameRuns, installationQuery, isRegressed, isShortId, platformName, stateLabel } from "./issue-rules";

const frame = (inApp: boolean, file = "a.ts") => ({ function: "f", file, module: "", line: 3n, column: 0n, inApp, address: "" }) as StackFrame;

describe("issue rules", () => {
  it("puts states and platforms in words", () => {
    expect(stateLabel("unresolved")).toEqual({ label: "Unresolved", tone: "warning" });
    expect(stateLabel("resolved").label).toBe("Resolved");
    expect(stateLabel("ignored").tone).toBe("neutral");
    expect([platformName("ios"), platformName("android")]).toEqual(["iOS", "Android"]);
  });

  it("calls an issue regressed only while it is open again", () => {
    expect(isRegressed({ regressedTime: timestampNow(), state: "unresolved" })).toBe(true);
    expect(isRegressed({ regressedTime: timestampNow(), state: "resolved" })).toBe(false);
    expect(isRegressed({ regressedTime: undefined, state: "unresolved" })).toBe(false);
  });

  it("dates the daily counts back from today", () => {
    expect(dailyPoints([1n, 0n, 4n], new Date("2026-12-31T08:00:00Z"))).toEqual([
      { day: "2026-12-29", value: 1 },
      { day: "2026-12-30", value: 0 },
      { day: "2026-12-31", value: 4 },
    ]);
    expect(countLabel(1n, "event", "events")).toBe("1 event");
    expect(countLabel(1204, "event", "events")).toBe("1,204 events");
  });

  it("locates frames and groups library frames together", () => {
    expect(frameLocation(frame(true, "src/cart.ts"))).toBe("src/cart.ts:3");
    expect(frameLocation({ file: "", line: 0n, column: 0n, address: "0x1f", module: "libc.so" })).toBe("0x1f");
    expect(frameRuns([frame(true), frame(false), frame(false), frame(true)]).map((r) => [r.inApp, r.frames.length])).toEqual([
      [true, 1],
      [false, 2],
      [true, 1],
    ]);
  });

  it("accepts short IDs from everyone and user ID hashes only from sensitive roles", () => {
    expect(installationQuery(" 9F3A12BC ", false)).toEqual({ query: "9f3a12bc" });
    expect(installationQuery("9f3a12bc", false)).toEqual({ query: "9f3a12bc" });
    expect(installationQuery("a".repeat(32), true)).toEqual({ query: "a".repeat(32) });
    expect(installationQuery("a".repeat(32), false)).toEqual({ error: "Only owners, admins and developers can search by user ID hash." });
    expect(installationQuery("9f3a", true)).toHaveProperty("error");
    expect(installationQuery("not-hex-at-all!", false)).toHaveProperty("error");
    expect(isShortId("0123456789abcdef")).toBe(true);
    expect(isShortId("javascript:alert")).toBe(false);
  });

  it("groups a timeline by session in its order", () => {
    const e = (sessionId: string) => ({ sessionId }) as TimelineEntry;
    expect(bySession([e("s2"), e("s2"), e("s1"), e("s2")]).map((g) => [g.sessionId, g.entries.length])).toEqual([
      ["s2", 2],
      ["s1", 1],
      ["s2", 1],
    ]);
  });
});
