import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Store policy docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["App Store and Google Play rules"]);
    for (const id of ["apple", "google", "what-may-change", "what-patchpilot-enforces"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("quotes Apple's §3.3.1(B) on interpreted code", () => {
    render(<Page />);
    expect(screen.getByText(/Interpreted code may be downloaded to an Application/)).toBeTruthy();
  });
});
