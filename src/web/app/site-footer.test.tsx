import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SiteFooter } from "./site-footer";

describe("SiteFooter", () => {
  afterEach(cleanup);

  it("links to the docs and their support page", () => {
    render(<SiteFooter />);
    const docs = within(screen.getByRole("navigation", { name: "Docs" }));
    expect(docs.getByRole("link", { name: "Overview" }).getAttribute("href")).toBe("/docs");
    expect(docs.getByRole("link", { name: "Support" }).getAttribute("href")).toBe("/docs/support");
  });

  it("links to the vulnerability disclosure page", () => {
    render(<SiteFooter />);
    const trust = within(screen.getByRole("navigation", { name: "Trust" }));
    expect(trust.getByRole("link", { name: "Report a vulnerability" }).getAttribute("href")).toBe("/docs/security");
  });

  it("shows the closing call to action unless told not to", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("heading", { name: /without handing over your keys/ })).toBeTruthy();
    cleanup();
    render(<SiteFooter cta={false} />);
    expect(screen.queryByRole("heading", { name: /without handing over your keys/ })).toBeNull();
  });
});
