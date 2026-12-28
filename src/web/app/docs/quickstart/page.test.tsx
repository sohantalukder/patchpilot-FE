import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Quickstart docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Quickstart"]);
    for (const id of ["install-cli", "create-app", "sign-in", "init", "keys", "sdk", "release", "update", "deploy", "roll-out", "verify"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("renders the step path and summary", () => {
    render(<Page />);
    expect(screen.getByRole("navigation", { name: "From account to first update" }).querySelectorAll("a")).toHaveLength(7);
    expect(screen.getByRole("complementary", { name: "At a glance" })).toBeTruthy();
  });
});
