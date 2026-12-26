import { Platform, type ProblemDevice } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { eventLabel, familyTotals, problemLabel, problemsCsv, runtimeLabel, shortId } from "./problem-rules";

describe("problem rules", () => {
  it("names problems in words and keeps unknown ones readable", () => {
    expect(problemLabel("rollback.unhealthy")).toBe("Crashed before confirming");
    expect(problemLabel("download.new_reason")).toBe("download new reason");
  });

  it("adds installations up by family and shortens long IDs", () => {
    expect(familyTotals([{ problem: "download.network", installations: 3 }, { problem: "download.storage", installations: 2 }, { problem: "stuck.unconfirmed", installations: 1 }])).toEqual({ download: 5, stuck: 1 });
    expect(shortId("a91f00000000000000c2e7")).toBe("a91f…c2e7");
    expect(shortId("install-a")).toBe("install-a");
  });

  it("labels a runtime by its versions and React Native version", () => {
    const rts = [{ id: "r1", platform: Platform.ANDROID, frameworkVersion: "0.79.2", versions: ["4.2.0", "4.1.9", "4.1.0"] }] as never;
    expect(runtimeLabel(rts, "r1")).toBe("4.2.0, 4.1.9… · RN 0.79.2");
    expect(runtimeLabel(rts, "r2")).toBe("Unknown build");
  });

  it("writes CSV with full IDs and defuses spreadsheet formulas", () => {
    const d = [{ installationId: "install-cccc", platform: Platform.ANDROID, runtimeId: "r1", channel: "=cmd", problem: "download.network", tries: 2, osVersion: "14", sdkVersion: "0.2.0", firstSeen: { seconds: 0n }, lastSeen: { seconds: 60n } }] as unknown as ProblemDevice[];
    const csv = problemsCsv(d, []);
    expect(csv.split("\n")[1]).toBe("install-cccc,Android,14,0.2.0,Unknown build,'=cmd,No network,2,1970-01-01T00:00:00.000Z,1970-01-01T00:01:00.000Z");
  });

  it("tells a device's events in words", () => {
    const e = (type: string, updateNumber = 4, error = "") => ({ type, updateNumber, error }) as never;
    expect(eventLabel(e("update_download_failed", 4, "network"))).toBe("Download of Update #4 failed: No network");
    expect(eventLabel(e("update_rolled_back", 4, "unhealthy"))).toBe("Rolled back Update #4: Crashed before confirming");
    expect(eventLabel(e("session_start", 0))).toBe("Started the app on the store build");
  });
});
