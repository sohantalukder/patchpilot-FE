import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CompareSection } from "./compare-section";

describe("CompareSection", () => {
  afterEach(cleanup);

  it("is a section labelled by its h2", () => {
    render(
      <CompareSection id="fit" eyebrow="Fit" title="Who it is for" lead="Lead.">
        <p>Body.</p>
      </CompareSection>,
    );
    expect(screen.getByRole("region", { name: "Who it is for" }).id).toBe("fit");
    expect(screen.getByRole("heading", { level: 2, name: "Who it is for" })).toBeTruthy();
  });
});
