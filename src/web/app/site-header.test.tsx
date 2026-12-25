import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SiteHeader } from "./site-header";

describe("SiteHeader", () => {
  afterEach(cleanup);

  it("links home, to the home page sections and to the docs", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "PatchPilot home" }).getAttribute("href")).toBe("/");
    const nav = within(screen.getByRole("navigation", { name: "Site" }));
    expect(nav.getByRole("link", { name: "Docs" }).getAttribute("href")).toBe("/docs");
    expect(nav.getByRole("link", { name: "Security" }).getAttribute("href")).toBe("/#security");
  });
});
