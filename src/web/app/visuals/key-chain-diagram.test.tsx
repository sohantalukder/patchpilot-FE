import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { KeyChainDiagram } from "./key-chain-diagram";

describe("KeyChainDiagram", () => {
  afterEach(cleanup);

  it("names both drawings, captions the figure and gives a text version", () => {
    render(<KeyChainDiagram />);
    expect(screen.getAllByRole("img", { name: "The chain of trust roots" })).toHaveLength(2);
    expect(screen.getByRole("figure").querySelector("figcaption")?.textContent).toContain("threshold of the previous root keys");
    const list = within(screen.getByRole("group")).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    expect(list.textContent).toContain("only if a threshold of root keys is lost");
  });
});
