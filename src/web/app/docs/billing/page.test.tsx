import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Plans and billing docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Plans and billing"]);
    for (const id of ["plans", "healthy-activation", "limits", "over-quota", "payments"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("states every plan price and limit", () => {
    const { container } = render(<Page />);
    const text = container.textContent ?? "";
    for (const s of ["$9", "$29", "$99", "25,000", "100,000", "500,000", "365 days", "14 days", "7 days of grace"]) expect(text).toContain(s);
    expect(screen.getByRole("row", { name: /^Free/ }).textContent).toContain("500");
  });
});
