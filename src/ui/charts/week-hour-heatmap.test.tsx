import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { byWeekHour, extremes, WeekHourHeatmap } from "./week-hour-heatmap";

afterEach(cleanup);

describe("WeekHourHeatmap", () => {
  it("adds UTC hours up per local weekday and hour, Monday first", () => {
    const grid = byWeekHour([
      { day: "2026-12-28", hour: 14, count: 3 },
      { day: "2026-12-21", hour: 14, count: 2 },
      { day: "2026-12-27", hour: 3, count: 1 },
    ], "UTC");
    expect(grid[0]![14]).toBe(5);
    expect(grid[6]![3]).toBe(1);
    expect(extremes(grid).high).toEqual([0, 14]);
  });

  it("names the busiest hour and reads out a focused cell", () => {
    render(<WeekHourHeatmap points={[{ day: "2026-12-25", hour: 20, count: 9 }]} unit={["app start", "app starts"]} label="App starts by weekday and hour" timeZone="UTC" />);
    expect(screen.getByRole("img", { name: "App starts by weekday and hour" })).toBeTruthy();
    expect(screen.getByText(/Most on Fridays/)).toBeTruthy();
    const cell = screen.getAllByLabelText(/^Friday, .*: 9 app starts$/)[0]!;
    fireEvent.focus(cell);
    expect(screen.getByText("9 app starts")).toBeTruthy();
  });
});

describe("byWeekHour in another time zone", () => {
  it("moves a late Sunday UTC hour into Monday morning in Dhaka (UTC+6)", () => {
    expect(byWeekHour([{ day: "2026-12-27", hour: 20, count: 4 }], "Asia/Dhaka")[0]![2]).toBe(4);
  });
});
