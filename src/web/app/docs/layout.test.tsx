import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/docs" }));

const { default: DocsLayout } = await import("./layout");

describe("DocsLayout", () => {
  afterEach(cleanup);

  it("wraps the page in the site header, a main landmark with both navs, and the footer", () => {
    render(
      <DocsLayout>
        <p>Page body</p>
      </DocsLayout>,
    );
    expect(screen.getByRole("link", { name: "Skip to content" })).toBeTruthy();
    expect(screen.getByRole("main").textContent).toContain("Page body");
    expect(screen.getByRole("navigation", { name: "Documentation" })).toBeTruthy();
    expect(screen.getByRole("contentinfo")).toBeTruthy();
  });
});
