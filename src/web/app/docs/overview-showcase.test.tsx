import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { OverviewShowcase } from "./overview-showcase";

describe("OverviewShowcase", () => {
  afterEach(cleanup);

  it("labels itself as an illustration and keeps the drawing out of the tab order and accessibility tree", () => {
    const { container } = render(<OverviewShowcase />);
    expect(screen.getByText("Illustration with example data")).toBeTruthy();
    const drawing = container.querySelector("figure > div")!;
    expect(drawing.hasAttribute("inert")).toBe(true);
    expect(drawing.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector(":scope > figure > figcaption")?.textContent).toContain("checks both signatures");
  });

  it("shows the real CLI commands that sign the update and the rollout step", () => {
    const { container } = render(<OverviewShowcase />);
    const text = container.querySelector("pre")!.textContent!;
    expect(text).toContain("patchpilot update create --platform android");
    expect(text).toContain("patchpilot deploy step 3f9a1c --percent 25");
  });
});
