import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("PatchPilot vs Expo EAS Update page", () => {
  afterEach(cleanup);

  it("has one h1 and every section", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["PatchPilot vs Expo EAS Update"]);
    for (const id of ["features", "choose-expo", "choose-patchpilot", "migrate"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("shows the table with the check date and links the migration guide", () => {
    render(<Page />);
    expect(screen.getByRole("region", { name: "PatchPilot and Expo EAS Update compared" }).tabIndex).toBe(0);
    expect(screen.getByText(/Checked 28 December 2026/)).toBeTruthy();
    expect(screen.getByRole("complementary", { name: "At a glance" })).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Signing with your own key" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Read the migration guide" }).getAttribute("href")).toBe("/docs/migrate");
  });
});
