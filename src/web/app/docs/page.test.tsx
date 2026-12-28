import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Overview docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Overview"]);
    for (const id of ["what-it-is", "limits", "how-it-fits", "next"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("renders its diagrams and summary", () => {
    render(<Page />);
    expect(screen.getAllByRole("img", { name: "How PatchPilot fits together" })).toHaveLength(2);
    expect(screen.getByRole("complementary", { name: "At a glance" })).toBeTruthy();
  });
});
