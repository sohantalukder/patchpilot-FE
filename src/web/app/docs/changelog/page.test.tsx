import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Changelog docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Changelog"]);
    for (const id of ["react-native-sdk", "react-native-data", "kotlin", "swift", "flutter", "monitor", "cli", "versioning"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("lists the React Native SDK 0.2.0 with its date and no publish status", () => {
    render(<Page />);
    const section = document.getElementById("react-native-sdk");
    expect(section?.textContent).toContain("0.2.0 (2026-12-27)");
    expect(section?.textContent).not.toMatch(/published/i);
  });
});
