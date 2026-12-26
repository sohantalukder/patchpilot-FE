import { Platform, type StoreActionInput, type StoreRelease } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import {
  actionState,
  canonicalRows,
  connectionStatus,
  describeAction,
  fractionLabel,
  opsFor,
  reachLabel,
  releaseStatus,
  requesterLabel,
  reviewLabel,
  shortDigest,
  summaryReleases,
  trackLabel,
  versionCodes,
} from "./store-rules";

const rel = (r: Partial<StoreRelease>) =>
  ({ platform: Platform.ANDROID, track: "production", status: "in_progress", rolloutFraction: 0, phasedState: "", phasedDay: 0, build: "45", ...r }) as StoreRelease;

const input = (a: Partial<StoreActionInput>) =>
  ({ platform: Platform.ANDROID, op: "rollout", track: "production", versionCodes: [45n], userFraction: 0, hasInAppUpdatePriority: false, inAppUpdatePriority: 0, appVersion: "", build: "", phased: false, ...a }) as StoreActionInput;

describe("labels", () => {
  it("words connection, release and action states, never color alone", () => {
    expect(connectionStatus("none")).toEqual({ label: "Not connected", tone: "neutral" });
    expect(connectionStatus("unchecked").label).toBe("Checking");
    expect(connectionStatus("ok")).toEqual({ label: "Connected", tone: "success" });
    expect(connectionStatus("failing")).toEqual({ label: "Failing", tone: "danger" });
    expect(releaseStatus("halted")).toEqual({ label: "Paused", tone: "warning" });
    expect(releaseStatus("in_progress").label).toBe("Rolling out");
    expect(releaseStatus("something_new").label).toBe("Something new");
    expect(actionState("awaiting_approval").label).toBe("Waiting for approval");
  });

  it("names Play tracks as Play Console does", () => {
    expect(trackLabel("internal")).toBe("Internal testing");
    expect(trackLabel("testflight")).toBe("TestFlight");
    expect(trackLabel("qa-team")).toBe("qa-team");
    expect(reviewLabel("WAITING_FOR_REVIEW")).toBe("Waiting for review");
  });
});

describe("reach", () => {
  it("shows Play's share as a percentage", () => {
    expect(fractionLabel(0.1)).toBe("10%");
    expect(fractionLabel(0.005)).toBe("0.5%");
    expect(fractionLabel(0.333)).toBe("33.3%");
    expect(reachLabel(rel({ rolloutFraction: 0.25 }))).toBe("25%");
    expect(reachLabel(rel({ status: "completed" }))).toBe("100%");
    expect(reachLabel(rel({ status: "ready" }))).toBe("");
  });

  it("shows Apple's phased release day and state", () => {
    expect(reachLabel(rel({ phasedState: "active", phasedDay: 3 }))).toBe("Day 3 of 7");
    expect(reachLabel(rel({ phasedState: "paused", phasedDay: 4 }))).toBe("Day 4 of 7, paused");
    expect(reachLabel(rel({ phasedState: "complete", phasedDay: 7 }))).toBe("Phased release complete");
  });
});

describe("opsFor", () => {
  it("offers Play rollout controls by state", () => {
    expect(opsFor(rel({ rolloutFraction: 0.1 }))).toEqual(["rollout", "halt", "complete"]);
    expect(opsFor(rel({ status: "halted", rolloutFraction: 0.1 }))).toEqual(["resume", "complete"]);
    expect(opsFor(rel({ status: "completed" }))).toEqual([]);
    expect(opsFor(rel({ track: "internal", status: "completed", build: "45+46" }))).toEqual(["promote"]);
    expect(opsFor(rel({ track: "internal", status: "failed" }))).toEqual([]);
    expect(opsFor(rel({ build: "not-a-code" }))).toEqual([]);
  });

  it("offers review and phased release controls on iOS", () => {
    expect(opsFor(rel({ platform: Platform.IOS, track: "testflight", status: "ready" }))).toEqual(["submit"]);
    expect(opsFor(rel({ platform: Platform.IOS, track: "app_store", status: "approved", phasedState: "active" }))).toEqual(["halt", "complete"]);
    expect(opsFor(rel({ platform: Platform.IOS, track: "app_store", status: "approved", phasedState: "paused" }))).toEqual(["resume", "complete"]);
    expect(opsFor(rel({ platform: Platform.IOS, track: "app_store", status: "submitted" }))).toEqual([]);
  });

  it("reads version codes from an Android build", () => {
    expect(versionCodes("45+46")).toEqual([45n, 46n]);
    expect(versionCodes("1.2")).toEqual([]);
  });
});

describe("describeAction", () => {
  it("says what an Android change does", () => {
    expect(describeAction(input({ op: "promote", track: "production", userFraction: 0.1, hasInAppUpdatePriority: true, inAppUpdatePriority: 3, appVersion: "1.2.0" }))).toBe(
      "Promote build 45 (1.2.0) to Production, rolling out to 10%, in-app update priority 3",
    );
    expect(describeAction(input({ op: "promote" }))).toBe("Promote build 45 to Production, for everyone");
    expect(describeAction(input({ op: "rollout", userFraction: 0.5 }))).toBe("Roll out build 45 on Production to 50%");
    expect(describeAction(input({ op: "halt", userFraction: 0.5 }))).toBe("Pause the rollout of build 45 on Production");
    expect(describeAction(input({ op: "complete", versionCodes: [45n, 46n] }))).toBe("Release build 45+46 on Production to everyone");
  });

  it("says what an iOS change does", () => {
    const ios = { platform: Platform.IOS, track: "", versionCodes: [], appVersion: "1.2.0" };
    expect(describeAction(input({ ...ios, op: "submit", build: "45", phased: true }))).toBe("Submit 1.2.0 (build 45) for App Store review with a 7-day phased release");
    expect(describeAction(input({ ...ios, op: "halt" }))).toBe("Pause the phased release of 1.2.0");
  });
});

describe("canonicalRows", () => {
  it("lists what the digest covers, without IDs", () => {
    const json = JSON.stringify({
      version: 1,
      orgId: "8d3c…",
      appId: "1f0a…",
      platform: "android",
      op: "promote",
      track: "production",
      versionCodes: [45, 46],
      userFraction: 0.1,
      inAppUpdatePriority: 0,
      requestedBy: "person-uuid",
      requestedAt: "2026-12-26T10:00:00Z",
    });
    expect(canonicalRows(json)).toEqual([
      { label: "Platform", value: "Android" },
      { label: "Change", value: "promote" },
      { label: "Track", value: "Production" },
      { label: "Version codes", value: "45, 46" },
      { label: "Rollout", value: "10%" },
      { label: "In-app update priority", value: "0" },
      { label: "Requested at", value: "2026-12-26T10:00:00Z" },
    ]);
    expect(canonicalRows("not json")).toEqual([]);
  });

  it("shortens a digest for comparison", () => {
    expect(shortDigest("a".repeat(64))).toBe(`${"a".repeat(16)}…`);
  });
});

describe("requesterLabel", () => {
  it("names you or another member, and the CLI", () => {
    expect(requesterLabel({ requestedByMe: true, requestedByToken: false })).toBe("You");
    expect(requesterLabel({ requestedByMe: false, requestedByToken: true })).toBe("Another member, from the CLI");
  });
});

describe("summaryReleases", () => {
  it("leads with each platform's newest live production release, else its newest", () => {
    const a = rel({ id: "a", track: "internal", status: "completed" });
    const b = rel({ id: "b", track: "production", status: "superseded" });
    const c = rel({ id: "c", track: "production", status: "in_progress" });
    const d = rel({ id: "d", platform: Platform.IOS, track: "testflight", status: "ready" });
    expect(summaryReleases([a, b, c, d]).map((r) => r.id)).toEqual(["c", "d"]);
    expect(summaryReleases([b])).toEqual([]);
  });
});
