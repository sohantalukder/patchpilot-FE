import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Signing and keys docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Signing and keys"]);
    for (const id of ["two-keys", "roots", "server", "rotation", "lost-keys"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("renders its diagrams and summary", () => {
    render(<Page />);
    expect(screen.getAllByRole("figure")).toHaveLength(2);
    expect(screen.getAllByRole("img", { name: "The chain of trust roots" })).toHaveLength(2);
    expect(screen.getByRole("complementary", { name: "At a glance" })).toBeTruthy();
  });
});
