import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Support docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Support"]);
    for (const id of ["issues", "discord", "report"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("says plainly that GitHub issues and Discord are not open yet", () => {
    render(<Page />);
    expect(document.getElementById("issues")?.textContent).toContain("Coming soon");
    expect(document.getElementById("discord")?.textContent).toContain("Coming soon");
  });
});
