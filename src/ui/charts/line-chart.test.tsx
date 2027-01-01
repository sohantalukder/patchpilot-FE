import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { axisTicks, LineChart, niceMax, spread } from "./line-chart";

afterEach(cleanup);

const days = ["2026-12-24", "2026-12-25", "2026-12-26"];

describe("LineChart", () => {
  it("names hours through labelOf", () => {
    render(<LineChart days={["2027-01-01T05:00", "2027-01-01T06:00"]} label="Errors" labelOf={(d) => `${d.slice(11)} UTC`} series={[{ key: "a", label: "All", values: [1, 4], color: "var(--chart-1)" }]} />);
    expect(screen.getByLabelText("06:00 UTC: All 4")).toBeTruthy();
  });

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

  it("splits the axis into whole steps", () => {
    expect(axisTicks(0)).toEqual([0, 1]);
    expect(axisTicks(2)).toEqual([0, 1, 2]);
    expect(axisTicks(3)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(axisTicks(80)).toEqual([0, 25, 50, 75, 100]);
    expect(axisTicks(40)).toEqual([0, 10, 20, 30, 40, 50]);
  });

  it("spreads date labels from the first day to the last", () => {
    expect(spread(1)).toEqual([0]);
    expect(spread(3)).toEqual([0, 1, 2]);
    expect(spread(7)).toEqual([0, 2, 4, 6]);
    expect(spread(30)).toEqual([0, 6, 12, 18, 24, 29]);
    expect(spread(365)).toEqual([0, 73, 146, 219, 292, 364]);
  });

  it("marks today as so far, keeps a tapped day after the pointer lifts, and shows every value on request", () => {
    render(<LineChart days={days} label="Downloads" partial series={[{ key: "d", label: "Downloaded", values: [10, 20, 3], color: "var(--chart-1)" }]} />);
    expect(screen.getByText("Dec 26 (so far)", { selector: "span" })).toBeTruthy();
    const day = screen.getByLabelText("Dec 24: Downloaded 10");
    fireEvent.pointerDown(day, { pointerType: "touch" });
    fireEvent.pointerLeave(screen.getByRole("img", { name: "Downloads" }), { pointerType: "touch" });
    expect(screen.getByText("10", { selector: ".font-medium" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show values" }));
    expect(screen.getByRole("button", { name: "Hide values" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("cell", { name: "Dec 26 (so far)" })).toBeTruthy();
  });

  it("leaves a gap where a series has no value and reads it as no data", () => {
    const { container } = render(<LineChart days={days} label="Share" series={[{ key: "s", label: "Share", values: [10, undefined, 30], color: "var(--chart-1)" }]} />);
    expect(container.querySelector("path")!.getAttribute("d")!.match(/M/g)).toHaveLength(2);
    expect(screen.getByLabelText("Dec 25: Share no data")).toBeTruthy();
  });
});
