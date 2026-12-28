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
      "Store releases",
    ]);
    expect(within(table).getAllByRole("rowheader")).toHaveLength(6);
  });

  it("gives code updates to React Native only, in words for screen readers", () => {
    render(<PlatformCoverage />);
    const codeCell = (name: string) => within(screen.getByRole("rowheader", { name: new RegExp(name) }).closest("tr")!).getAllByRole("cell")[0]!.textContent;
    expect(codeCell("Bare React Native")).toBe("Included");
    for (const name of ["Flutter", "Swift", "Kotlin Multiplatform", "Expo"]) expect(codeCell(name)).toBe("Not included");
  });

  it("names the store and agent connections", () => {
    render(<PlatformCoverage />);
    for (const name of ["Google Play", "App Store Connect", "AI agents over MCP"]) expect(screen.getByText(name)).toBeTruthy();
  });
});
