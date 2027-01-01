import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Issues and alerts docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Issues and alerts"]);
    for (const id of ["grouping", "states", "search", "issue-page", "monitors"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });
});
