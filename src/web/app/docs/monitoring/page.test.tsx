import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("App monitoring docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["App monitoring"]);
    for (const id of ["overview", "captured", "platforms", "console", "limits", "not-supported"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("states the SDK status and the daily caps", () => {
    render(<Page />);
    expect(document.getElementById("overview")?.textContent).toContain("version 0.1.0");
    expect(document.getElementById("limits")?.textContent).toContain("2,000,000");
  });
});
