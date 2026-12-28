import { cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

const panels = ["react-native", "flutter", "native", "kmp", "flags", "store"];
const matrices = [
  "Over-the-air update tools compared",
  "Flutter tools compared",
  "Config and flag tools for native apps compared",
  "Config and flag tools for Kotlin Multiplatform compared",
  "Remote config and feature flag tools compared",
  "Store release tools compared",
];

describe("Compare page", () => {
  afterEach(cleanup);

  it("has one h1 and every section", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["How PatchPilot compares"]);
    for (const id of ["table", "who", "differences", "rollouts", "others-stronger", "not-for-you", "next"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("opens with the platform coverage figure and an at-a-glance summary", () => {
    render(<Page />);
    expect(screen.getAllByRole("img", { name: "What PatchPilot covers on each platform" }).length).toBeGreaterThan(0);
    expect(screen.getByRole("complementary", { name: "At a glance" })).toBeTruthy();
  });

  it("has a tab per platform that opens its panel", () => {
    render(<Page />);
    const names = screen.getAllByRole("tab").map((t) => t.textContent);
    expect(names).toEqual(["React Native updates", "Flutter", "Native Android and iOS", "Kotlin Multiplatform", "Feature flags and config", "Store releases"]);
    for (const id of panels) expect(document.getElementById(id)?.getAttribute("role")).toBe("tabpanel");
    expect(screen.getByRole("tabpanel").id).toBe("react-native");
  });

  it("puts every panel's matrix in the server HTML with the check date", () => {
    const html = renderToString(<Page />);
    for (const label of matrices) expect(html).toContain(`aria-label="${label}"`);
    expect(html.match(/Checked (<!-- -->)?28 December 2026/g)).toHaveLength(matrices.length);
    for (const tool of ["Shorebird", "Firebase Remote Config", "LaunchDarkly", "ConfigCat", "Statsig", "Fastlane", "Bitrise Release Management", "Codemagic"]) expect(html).toContain(tool);
  });

  it("states each platform's gap", () => {
    const html = renderToString(<Page />);
    expect(html).toContain("PatchPilot does not push Dart code. Shorebird does");
    expect(html).toContain("Data only, no native code.");
  });

  it("shows the keys scorecard and the labelled rollout illustration", () => {
    render(<Page />);
    expect(screen.getByRole("figure", { name: "Who can publish to your users' devices?" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Rollout percentage" })).toBeTruthy();
    expect(screen.getAllByText(/Illustration/).length).toBeGreaterThan(0);
  });

  it("links every detailed comparison and the docs", () => {
    render(<Page />);
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    for (const href of ["/compare/expo-updates", "/compare/codepush", "/compare/flutter", "/compare/feature-flags", "/compare/store-releases", "/docs/get-started", "/docs/signing"]) {
      expect(hrefs).toContain(href);
    }
  });
});
