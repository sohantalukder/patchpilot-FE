import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Sparkline } from "./sparkline";

afterEach(cleanup);

describe("Sparkline", () => {
  it("draws a column per day with a day that had events, and names the total", () => {
    const { container } = render(<Sparkline daily={[0n, 2n, 5n]} />);
    expect(screen.getByRole("img", { name: "7 events over 3 days" })).toBeTruthy();
    expect(container.querySelectorAll("rect")).toHaveLength(3);
  });
});
