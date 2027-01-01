import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { BarList } from "./bar-list";

afterEach(cleanup);

describe("BarList", () => {
  it("writes values with the given format", () => {
    render(<BarList label="Slowest" rows={[{ key: "a", label: "CartPage", value: 1400 }]} format={(n) => `${n / 1000} s`} />);
    expect(screen.getByText("1.4 s")).toBeTruthy();
  });

  it("shows labels and values as text and sizes bars against the scale", () => {
    const { container } = render(<BarList label="Stages" of={200} rows={[{ key: "a", label: "Downloaded", value: 100, note: "(50%)" }]} />);
    expect(screen.getByRole("list", { name: "Stages" })).toBeTruthy();
    expect(screen.getByText("Downloaded")).toBeTruthy();
    expect(screen.getByText("(50%)")).toBeTruthy();
    expect((container.querySelector("[style]") as HTMLElement).style.width).toBe("50%");
  });

  it("shows the first rows, then all of them, and never draws a bar past the scale", () => {
    const rows = [1, 2, 3].map((n) => ({ key: `r${n}`, label: `Row ${n}`, value: n * 10 }));
    const { container } = render(<BarList label="Rows" of={15} limit={2} rows={rows} />);
    expect(screen.queryByText("Row 3")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show all 3" }));
    expect(screen.getByText("Row 3")).toBeTruthy();
    expect(Array.from(container.querySelectorAll<HTMLElement>("[style]")).map((e) => e.style.width)).toEqual(["66.6667%", "100%", "100%"]);
  });
});
