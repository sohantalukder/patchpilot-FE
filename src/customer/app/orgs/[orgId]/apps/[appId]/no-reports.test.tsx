import { cleanup, render, screen } from "@testing-library/react";
import { Framework, Platform, type App } from "@patchpilot/api/customer";
import { afterEach, describe, expect, it } from "vitest";

import { NoReports, sessionSnippets } from "./no-reports";

afterEach(cleanup);

const app = (framework: Framework, ...platforms: Platform[]) => ({ framework, platforms: platforms.map((platform) => ({ platform, storeId: "com.example.app" })) }) as Pick<App, "framework" | "platforms">;

describe("NoReports", () => {
  it("gives each framework its own line of code", () => {
    expect(sessionSnippets(app(Framework.REACT_NATIVE, Platform.IOS))[0]!.code).toContain("--telemetry --platform ios");
    expect(sessionSnippets(app(Framework.FLUTTER, Platform.ANDROID, Platform.IOS)).map((s) => s.label)).toEqual(["Dart"]);
    expect(sessionSnippets(app(Framework.KOTLIN_MULTIPLATFORM, Platform.ANDROID, Platform.IOS)).map((s) => s.label)).toEqual(["Kotlin"]);
    expect(sessionSnippets(app(Framework.NATIVE, Platform.IOS)).map((s) => s.label)).toEqual(["Swift"]);
    expect(sessionSnippets(app(Framework.NATIVE, Platform.ANDROID, Platform.IOS)).map((s) => s.label)).toEqual(["Kotlin", "Swift"]);
  });

  it("says what fills the charts and shows the call", () => {
    render(<NoReports app={app(Framework.FLUTTER, Platform.ANDROID)} />);
    expect(screen.getByText("No device reports yet.")).toBeTruthy();
    expect(screen.getByText(/reports a session/)).toBeTruthy();
    expect(screen.getByText("PatchPilotData.instance.reportSession();")).toBeTruthy();
  });
});
