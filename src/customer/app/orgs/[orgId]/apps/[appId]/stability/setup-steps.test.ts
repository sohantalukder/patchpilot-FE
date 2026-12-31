import { timestampNow } from "@bufbuild/protobuf/wkt";
import { Framework, Platform } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { embedCommand, nextStep, setupSteps, startCode } from "./setup-steps";

const blank = { monitoring: "paused", sdkSeenTime: undefined, firstRecordDay: "", testErrorTime: undefined, newestBundleMap: "" };

describe("setupSteps", () => {
  it("starts at turning monitoring on", () => {
    expect(setupSteps(blank).map((s) => s.done)).toEqual([false, false, false, false]);
    expect(nextStep(setupSteps(blank))).toBe("on");
  });

  it("marks each step from what the server stored and completes after the test error", () => {
    const seen = { ...blank, monitoring: "on", sdkSeenTime: timestampNow() };
    expect(nextStep(setupSteps(seen))).toBe("consent");
    expect(nextStep(setupSteps({ ...seen, firstRecordDay: "2026-12-31" }))).toBe("test");
    expect(nextStep(setupSteps({ ...seen, firstRecordDay: "2026-12-31", testErrorTime: timestampNow() }))).toBeUndefined();
  });

  it("counts a paused app as not set up even after its devices reported", () => {
    expect(nextStep(setupSteps({ ...blank, sdkSeenTime: timestampNow(), firstRecordDay: "2026-12-30", testErrorTime: timestampNow() }))).toBe("on");
  });
});

describe("setupSteps for React Native", () => {
  const tested = { ...blank, monitoring: "on", sdkSeenTime: timestampNow(), firstRecordDay: "2026-12-31", testErrorTime: timestampNow() };

  it("adds the source map step only for React Native apps", () => {
    expect(setupSteps(tested, Framework.FLUTTER).map((s) => s.key)).not.toContain("symbols");
    expect(setupSteps(tested).map((s) => s.key)).not.toContain("symbols");
    expect(nextStep(setupSteps(tested, Framework.REACT_NATIVE))).toBe("symbols");
  });

  it("is done only once the newest bundle's map is ready", () => {
    expect(nextStep(setupSteps({ ...tested, newestBundleMap: "processing" }, Framework.REACT_NATIVE))).toBe("symbols");
    expect(nextStep(setupSteps({ ...tested, newestBundleMap: "rejected" }, Framework.REACT_NATIVE))).toBe("symbols");
    expect(nextStep(setupSteps({ ...tested, newestBundleMap: "ready" }, Framework.REACT_NATIVE))).toBeUndefined();
  });
});

describe("embedCommand and startCode", () => {
  it("writes the file where each framework's build reads it", () => {
    expect(embedCommand(Framework.FLUTTER, Platform.IOS)).toMatch(/--platform ios .* --out ios\/Runner\/PatchPilotMonitor.embedded.json$/);
    expect(embedCommand(Framework.REACT_NATIVE, Platform.ANDROID)).toMatch(/--out android\/app\/src\/main\/assets\/PatchPilotMonitor.embedded.json$/);
  });

  it("shows the app's own language", () => {
    expect(startCode(Framework.REACT_NATIVE, Platform.IOS)).toContain('Monitor.setConsent("granted")');
    expect(startCode(Framework.FLUTTER, Platform.ANDROID)).toContain("Consent.granted");
    expect(startCode(Framework.NATIVE, Platform.IOS)).toContain("PatchPilotMonitor.setConsent(.granted)");
    expect(startCode(Framework.NATIVE, Platform.ANDROID)).toContain("Consent.GRANTED");
  });
});

