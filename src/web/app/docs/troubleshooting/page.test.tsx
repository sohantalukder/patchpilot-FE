import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Troubleshooting docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Troubleshooting"]);
    for (const id of ["not-offered", "signature-errors", "fell-back", "downloads-fail", "rate-limits", "doctor", "store-sync", "where-to-look"]) {
      expect(document.getElementById(id)?.tagName).toBe("SECTION");
    }
  });

  it("renders its diagrams", () => {
    render(<Page />);
    expect(screen.getAllByRole("img", { name: "What happens to an update on a device" })).toHaveLength(2);
  });
});
