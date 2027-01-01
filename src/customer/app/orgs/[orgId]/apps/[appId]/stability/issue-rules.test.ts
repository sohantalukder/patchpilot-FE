import type { StackFrame, TimelineEntry } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { activityLine, bySession, countLabel, dailyPoints, frameLocation, frameRuns, installationQuery, conditionLabel, isShortId, platformName, priorityLabel, stateLabel, substatusLabel } from "./issue-rules";

const frame = (inApp: boolean, file = "a.ts") => ({ function: "f", file, module: "", line: 3n, column: 0n, inApp, address: "" }) as StackFrame;

describe("issue rules", () => {
  it("puts states and platforms in words", () => {
    expect(stateLabel("unresolved")).toEqual({ label: "Unresolved", tone: "warning" });
    expect(stateLabel("resolved").label).toBe("Resolved");
    expect(stateLabel("ignored").tone).toBe("neutral");
    expect([platformName("ios"), platformName("android")]).toEqual(["iOS", "Android"]);
  });

  it("calls an issue regressed only while it is open again", () => {
    expect(substatusLabel({ substatus: "regressed", state: "unresolved" })).toEqual({ label: "Regressed", tone: "danger" });
    expect(substatusLabel({ substatus: "escalating", state: "unresolved" })?.label).toBe("Escalating");
    expect(substatusLabel({ substatus: "new", state: "unresolved" })?.label).toBe("New");
    expect(substatusLabel({ substatus: "ongoing", state: "unresolved" })).toBeNull();
    expect(substatusLabel({ substatus: "regressed", state: "resolved" })).toBeNull();
    expect(priorityLabel("high")).toEqual({ label: "High", tone: "warning" });
    expect(priorityLabel("low").label).toBe("Low");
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
    expect(frameLocation({ file: "", line: 0n, column: 0n, address: "0x1f", module: "libc.so" })).toBe("libc.so 0x1f");
    expect(frameLocation({ file: "", line: 0n, column: 0n, address: "0x1f", module: "" })).toBe("0x1f");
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

describe("conditionLabel", () => {
  it("says why a resolved or ignored issue comes back", () => {
    expect(conditionLabel({ state: "resolved", resolvedVersion: "4.2.0", ignoreEventsLeft: 0, ignoreUntilEscalating: false })).toBe(
      "Resolved in the next release: comes back only on a version newer than 4.2.0",
    );
    expect(conditionLabel({ state: "ignored", resolvedVersion: "", ignoreEventsLeft: 1, ignoreUntilEscalating: true }, "Jan 2")).toBe(
      "Ignored: comes back after Jan 2 or after 1 more event or when it escalates",
    );
    expect(conditionLabel({ state: "ignored", resolvedVersion: "", ignoreEventsLeft: 0, ignoreUntilEscalating: false })).toBeNull();
    expect(conditionLabel({ state: "unresolved", resolvedVersion: "4.2.0", ignoreEventsLeft: 0, ignoreUntilEscalating: false })).toBeNull();
  });
});

describe("activityLine", () => {
  it("words a review mark and falls back for a former member", () => {
    expect(activityLine({ kind: "reviewed", value: "", valueName: "", actorName: "Rafi", actorId: "m1" })).toBe("Rafi marked it reviewed");
    expect(activityLine({ kind: "assignee", value: "m2", valueName: "Dana", actorName: "", actorId: "" })).toBe("Ownership rules assigned it to Dana");
    expect(activityLine({ kind: "link", value: "added", valueName: "", actorName: "Sam", actorId: "m3" })).toBe("Sam linked a tracker issue");
    expect(activityLine({ kind: "link", value: "removed", valueName: "", actorName: "Sam", actorId: "m3" })).toBe("Sam removed a tracker link");
    expect(activityLine({ actorId: "m1", kind: "reviewed", value: "", valueName: "", actorName: "" })).toBe("A former member marked it reviewed");
  });
});
