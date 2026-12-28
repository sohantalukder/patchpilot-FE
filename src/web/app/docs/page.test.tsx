import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Docs home", () => {
  afterEach(cleanup);

  it("has one h1, the quickstart and sign-up actions, and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["PatchPilot documentation"]);
    expect(screen.getByRole("link", { name: "Start the quickstart" }).getAttribute("href")).toBe("/docs/quickstart");
    expect(screen.getByRole("link", { name: "Create an account" }).getAttribute("href")).toBe("/docs/get-started");
    for (const id of ["start", "how-it-fits", "what-it-is", "limits", "next"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("shows the illustration, the architecture diagram and a link to every other docs page", () => {
    render(<Page />);
    expect(screen.getByText("Illustration with example data")).toBeTruthy();
    expect(screen.getAllByRole("img", { name: "How PatchPilot fits together" })).toHaveLength(2);
    for (const name of ["CLI", "Signing and keys", "Troubleshooting", "Report a vulnerability"]) {
      expect(screen.getAllByRole("link", { name: new RegExp(`^${name}`) }).length).toBeGreaterThan(0);
    }
  });
});
