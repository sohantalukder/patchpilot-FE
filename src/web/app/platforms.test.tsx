import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Platforms } from "./platforms";

describe("Platforms section", () => {
  afterEach(cleanup);

  it("keeps its id and heading, and shows the coverage figure and platform cards", () => {
    render(<Platforms />);
    expect(document.getElementById("platforms")?.tagName).toBe("SECTION");
    expect(screen.getByRole("heading", { level: 2, name: "React Native first. Data everywhere else." })).toBeTruthy();
    expect(screen.getAllByRole("img", { name: "What PatchPilot covers on each platform" }).length).toBeGreaterThan(0);
    for (const name of ["Bare React Native", "Flutter", "Kotlin Multiplatform", "Expo"]) expect(screen.getByRole("heading", { level: 3, name })).toBeTruthy();
    expect(document.querySelector("table")).toBeNull();
  });
});
