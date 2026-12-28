import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page, { metadata } from "./page";

describe("Signed remote config and feature flags compared page", () => {
  afterEach(cleanup);

  it("has one h1 and every section", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Signed remote config and feature flags compared"]);
    for (const id of ["features", "choose-others", "choose-patchpilot", "next"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("shows the matrix with the check date, a summary and the docs link", () => {
    render(<Page />);
    expect(screen.getByRole("region", { name: "Remote config and feature flag tools compared" }).tabIndex).toBe(0);
    expect(screen.getByText(/Checked 28 December 2026/)).toBeTruthy();
    expect(screen.getByRole("complementary", { name: "At a glance" })).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Signed payloads checked on the device" })).toBeTruthy();
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toContain("/docs/data");
  });

  it("has a canonical URL and breadcrumbs", () => {
    render(<Page />);
    expect(metadata.alternates?.canonical).toBe("/compare/feature-flags");
    expect(document.querySelector('script[type="application/ld+json"]')?.textContent).toContain("BreadcrumbList");
  });
});
