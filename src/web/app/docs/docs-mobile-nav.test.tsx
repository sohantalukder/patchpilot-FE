import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { docPages } from "./nav";

const nav = vi.hoisted(() => ({ pathname: "/docs/billing" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

const { DocsMobileNav } = await import("./docs-mobile-nav");

describe("DocsMobileNav", () => {
  afterEach(cleanup);

  it("names the current page and lists every page, closed by default", () => {
    const { container } = render(<DocsMobileNav />);
    expect(container.querySelector("details")?.open).toBe(false);
    expect(container.querySelector("summary")?.textContent).toContain("Plans and billing");
    const list = within(screen.getByRole("navigation", { name: "Documentation pages", hidden: true }));
    for (const p of docPages) expect(list.getByRole("link", { name: p.title, hidden: true }).getAttribute("href")).toBe(p.href);
    expect(list.getByRole("link", { name: "Plans and billing", hidden: true }).getAttribute("aria-current")).toBe("page");
  });
});
