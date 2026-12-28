import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DocSection } from "./doc-section";

describe("DocSection", () => {
  afterEach(cleanup);

  it("is a labelled section with a link to its own anchor", () => {
    render(
      <DocSection id="keys" title="Keys">
        <p>Body</p>
      </DocSection>,
    );
    const section = screen.getByRole("region", { name: /Keys/ });
    expect(section.id).toBe("keys");
    expect(screen.getByRole("link", { name: "Link to Keys" }).getAttribute("href")).toBe("#keys");
    expect(screen.getByText("Body")).toBeTruthy();
    expect(screen.getByText("Body").parentElement?.className).toBe("doc-prose");
  });

  it("leaves out the prose styles when plain", () => {
    render(
      <DocSection id="grid" title="Grid" plain>
        <p>Cards</p>
      </DocSection>,
    );
    expect(screen.getByText("Cards").parentElement?.className).not.toContain("doc-prose");
  });
});
