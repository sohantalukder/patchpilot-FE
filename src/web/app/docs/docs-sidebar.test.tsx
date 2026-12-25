import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { docPages } from "./nav";

const nav = vi.hoisted(() => ({ pathname: "/docs/cli" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

const { DocsSidebar } = await import("./docs-sidebar");

describe("DocsSidebar", () => {
  afterEach(cleanup);

  it("lists every docs page and marks only the current one", () => {
    render(<DocsSidebar />);
    const list = within(screen.getByRole("navigation", { name: "Documentation" }));
    for (const p of docPages) expect(list.getByRole("link", { name: p.title }).getAttribute("href")).toBe(p.href);
    expect(list.getByRole("link", { name: "CLI" }).getAttribute("aria-current")).toBe("page");
    expect(list.getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBeNull();
  });
});
