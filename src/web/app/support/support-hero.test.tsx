import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SupportHero } from "./support-hero";

afterEach(cleanup);

describe("SupportHero", () => {
  it("holds the page's h1 and keeps the illustration out of the accessibility tree", () => {
    const { container } = render(<SupportHero />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("How can we help?");
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });
});
