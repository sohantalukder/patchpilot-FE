import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { BarList } from "./bar-list";

afterEach(cleanup);

describe("BarList", () => {
  it("shows labels and values as text and sizes bars against the scale", () => {
    const { container } = render(<BarList label="Stages" of={200} rows={[{ key: "a", label: "Downloaded", value: 100, note: "(50%)" }]} />);
    expect(screen.getByRole("list", { name: "Stages" })).toBeTruthy();
    expect(screen.getByText("Downloaded")).toBeTruthy();
    expect(screen.getByText("(50%)")).toBeTruthy();
    expect((container.querySelector("[style]") as HTMLElement).style.width).toBe("50%");
  });
});
