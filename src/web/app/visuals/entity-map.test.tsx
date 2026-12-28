import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { EntityMap } from "./entity-map";

describe("EntityMap", () => {
  afterEach(cleanup);

  it("names both drawings, captions the figure and gives a text version", () => {
    render(<EntityMap />);
    expect(screen.getAllByRole("img", { name: "How PatchPilot's records relate" })).toHaveLength(2);
    expect(screen.getByRole("figure").querySelector("figcaption")?.textContent).toContain("binds to a runtime");
    const list = within(screen.getByRole("group")).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(8);
    expect(list.textContent).toContain("Rollout steps");
  });
});
