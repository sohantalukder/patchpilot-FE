import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AtAGlance } from "./at-a-glance";

describe("AtAGlance", () => {
  afterEach(cleanup);

  it("titles the summary and lists each item", () => {
    render(<AtAGlance items={["One fact.", "Another fact."]} />);
    const box = screen.getByRole("complementary", { name: "At a glance" });
    expect(within(box).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["One fact.", "Another fact."]);
  });
});
