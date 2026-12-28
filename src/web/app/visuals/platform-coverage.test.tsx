import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PlatformCoverage } from "./platform-coverage";

describe("PlatformCoverage", () => {
  afterEach(cleanup);

  it("is a figure with named wide and narrow drawings, a caption and a key in words", () => {
    render(<PlatformCoverage />);
    expect(screen.getAllByRole("img", { name: "What PatchPilot covers on each platform" })).toHaveLength(2);
    const caption = document.querySelector("figcaption")!;
    expect(caption.textContent).toContain("Only React Native gets code updates");
    for (const word of ["Code updates and data", "Data: config, flags, resources", "Store releases", "Read and draft, over MCP"]) {
      expect(caption.textContent).toContain(word);
    }
  });

  it("names every spoke in the drawing and in the text version", () => {
    render(<PlatformCoverage />);
    const text = document.querySelector("details")!.textContent!;
    for (const name of ["React Native", "Flutter", "Kotlin (Android, JVM)", "Swift (iOS)", "Kotlin Multiplatform", "Google Play", "App Store Connect", "AI agents (MCP)"]) {
      expect(text).toContain(name);
      expect(screen.getAllByText(name, { selector: "text" }).length).toBe(2);
    }
  });

  it("says only React Native gets code in the drawing's description", () => {
    render(<PlatformCoverage />);
    expect(document.getElementById("platform-coverage-wide-desc")!.textContent).toMatch(/React Native gets signed code updates and data\..*no code/);
  });
});
