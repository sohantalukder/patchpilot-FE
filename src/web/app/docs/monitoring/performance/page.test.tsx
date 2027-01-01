import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Performance and logs docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Performance and logs"]);
    for (const id of ["tracing", "performance-page", "metrics", "logs", "explore", "releases"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });
});
