import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LevelLegend, LevelMark } from "./level-mark";

describe("LevelMark", () => {
  afterEach(cleanup);

  it("shows the level as a word next to a hidden icon", () => {
    const { container } = render(<LevelMark level="unknown" />);
    expect(screen.getByText("Not documented")).toBeTruthy();
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("explains every level in the legend", () => {
    render(<LevelLegend />);
    const items = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toHaveLength(4);
    for (const word of ["Yes", "Partial", "No", "Not documented"]) expect(items.some((t) => t?.startsWith(word))).toBe(true);
  });
});
