import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PlatformCoverage } from "./platform-coverage";

describe("PlatformCoverage", () => {
  afterEach(cleanup);

  it("is a table with a row per platform and a column per capability", () => {
    render(<PlatformCoverage />);
    const table = screen.getByRole("table", { name: "What PatchPilot sends to each platform" });
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent)).toEqual([
      "Platform",
      "Code updates",
      "Config",
      "Flags",
      "Resources",
      "UI updates",
      "Store releases",
      "Monitoring",
    ]);
    expect(within(table).getAllByRole("rowheader")).toHaveLength(6);
  });

  it("gives code updates to React Native only, in words for screen readers", () => {
    render(<PlatformCoverage />);
    const codeCell = (name: string) => within(screen.getByRole("rowheader", { name: new RegExp(name) }).closest("tr")!).getAllByRole("cell")[0]!.textContent;
    expect(codeCell("Bare React Native")).toBe("Included");
    for (const name of ["Flutter", "Swift", "Kotlin Multiplatform", "Expo"]) expect(codeCell(name)).toBe("Not included");
  });

  it("gives UI updates to the native data SDKs, not React Native or Expo", () => {
    render(<PlatformCoverage />);
    const uiCell = (name: string) => within(screen.getByRole("rowheader", { name: new RegExp(name) }).closest("tr")!).getAllByRole("cell")[4]!.textContent;
    for (const name of ["Flutter", "Swift", "Kotlin Multiplatform"]) expect(uiCell(name)).toBe("Included");
    for (const name of ["Bare React Native", "Expo"]) expect(uiCell(name)).toBe("Not included");
  });

  it("gives monitoring to React Native, Flutter, Kotlin and Swift, not KMP shared code or Expo", () => {
    render(<PlatformCoverage />);
    const cell = (name: string) => within(screen.getByRole("rowheader", { name: new RegExp(name) }).closest("tr")!).getAllByRole("cell")[6]!.textContent;
    for (const name of ["Bare React Native", "Flutter", "Native Android", "Swift"]) expect(cell(name)).toBe("Included");
    for (const name of ["Kotlin Multiplatform", "Expo"]) expect(cell(name)).toBe("Not included");
  });

  it("names the store and agent connections", () => {
    render(<PlatformCoverage />);
    for (const name of ["Google Play", "App Store Connect", "AI agents over MCP"]) expect(screen.getByText(name)).toBeTruthy();
  });
});
