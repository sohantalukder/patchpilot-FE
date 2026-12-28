import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ArchitectureDiagram } from "./architecture-diagram";

describe("ArchitectureDiagram", () => {
  afterEach(cleanup);

  it("names both drawings, captions the figure and gives a text version", () => {
    render(<ArchitectureDiagram />);
    expect(screen.getAllByRole("img", { name: "How PatchPilot fits together" })).toHaveLength(2);
    expect(screen.getByRole("figure").querySelector("figcaption")?.textContent).toContain("holds no signing key");
    const list = within(screen.getByRole("group")).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    expect(list.textContent).toContain("falls back to the store build");
  });
});
