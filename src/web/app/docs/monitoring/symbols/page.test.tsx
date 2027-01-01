import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Readable stack traces docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Readable stack traces"]);
    for (const id of ["overview", "javascript", "r8", "native", "ios", "ci-extras"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });
});
