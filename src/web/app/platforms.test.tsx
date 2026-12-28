import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Platforms } from "./platforms";

describe("Platforms section", () => {
  afterEach(cleanup);

  it("keeps its id and heading, and shows the platform table", () => {
    render(<Platforms />);
    expect(document.getElementById("platforms")?.tagName).toBe("SECTION");
    expect(screen.getByRole("heading", { level: 2, name: "One account for every mobile app." })).toBeTruthy();
    const table = screen.getByRole("table", { name: "What PatchPilot sends to each platform" });
    for (const name of ["Bare React Native", "Flutter", "Kotlin Multiplatform", "Expo"]) expect(table.textContent).toContain(name);
  });
});
