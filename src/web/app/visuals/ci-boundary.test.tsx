import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CiBoundary } from "./ci-boundary";

describe("CiBoundary", () => {
  afterEach(cleanup);

  it("names both drawings, captions the figure and gives a text version", () => {
    render(<CiBoundary />);
    expect(screen.getAllByRole("img", { name: "The CI pipeline, split by key" })).toHaveLength(2);
    expect(screen.getByRole("figure").querySelector("figcaption")?.textContent).toContain("never a private key");
    const list = within(screen.getByRole("group")).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(list.textContent).toContain("patchpilot-deploy");
  });
});
