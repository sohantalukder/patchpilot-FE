import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DailyColumns } from "./daily-columns";

afterEach(cleanup);

const points = [
  { day: "2026-12-23", value: 0 },
  { day: "2026-12-24", value: 1 },
  { day: "2026-12-25", value: 40 },
];

describe("DailyColumns", () => {
  it("reads out the latest day, then the focused one", () => {
    render(<DailyColumns points={points} unit={["installation", "installations"]} label="Installations per day" />);
    expect(screen.getByRole("img", { name: "Installations per day" })).toBeTruthy();
    expect(screen.getByText("40 installations")).toBeTruthy();
    fireEvent.focus(screen.getByLabelText("Dec 24: 1 installation"));
    expect(screen.getByText("1 installation")).toBeTruthy();
  });

  it("names slots with a custom label and lists release markers", () => {
    render(<DailyColumns points={points} unit={["event", "events"]} label="Events" labelOf={(d) => `slot ${d.slice(8)}`} markers={[{ at: 1, label: "4.2.0" }]} />);
    expect(screen.getByLabelText("slot 24: 1 event")).toBeTruthy();
    expect(screen.getByRole("list", { name: "Releases on the chart" }).textContent).toBe("4.2.0 from slot 24");
  });

  it("carries every value in a table for screen readers", () => {
    render(<DailyColumns points={points} unit={["installation", "installations"]} label="Installations per day" />);
    expect(screen.getAllByRole("row")).toHaveLength(4);
  });
});
