import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LineChart, niceMax } from "./line-chart";

afterEach(cleanup);

const days = ["2026-12-24", "2026-12-25", "2026-12-26"];

describe("LineChart", () => {
  it("reads out every series on the latest day, then on the focused one, with the comparison's own date", () => {
    render(
      <LineChart
        days={days}
        label="Active installations"
        series={[
          { key: "now", label: "This period", values: [10, 20, 30], color: "var(--chart-1)" },
          { key: "prev", label: "Previous", values: [5, 6, 7], color: "var(--chart-muted)", dashed: true, days: ["2026-12-21", "2026-12-22", "2026-12-23"] },
        ]}
      />,
    );
    expect(screen.getByRole("img", { name: "Active installations" })).toBeTruthy();
    expect(screen.getByText("30", { selector: ".font-medium" })).toBeTruthy();
    expect(screen.getByText("(Dec 23)")).toBeTruthy();
    fireEvent.focus(screen.getByLabelText("Dec 25: This period 20, Previous 6"));
    expect(screen.getByText("20", { selector: ".font-medium" })).toBeTruthy();
    expect(screen.getByText("(Dec 22)")).toBeTruthy();
  });

  it("rounds the axis up to 1, 2 or 5 times a power of ten", () => {
    expect([0, 3, 12, 180, 4001].map(niceMax)).toEqual([1, 5, 20, 200, 5000]);
  });
});
