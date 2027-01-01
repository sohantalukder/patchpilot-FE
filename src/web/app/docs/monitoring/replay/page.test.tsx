import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Screenshots, replay and feedback docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Screenshots, replay and feedback"]);
    for (const id of ["switches", "screenshots", "replay", "feedback", "who"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });
});
