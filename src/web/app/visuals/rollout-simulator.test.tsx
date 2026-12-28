import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { RolloutSimulator, simulate } from "./rollout-simulator";

const readout = () => document.getElementById(screen.getByRole("img").getAttribute("aria-describedby")!)!;
const slider = () => screen.getByRole("slider", { name: "Rollout percentage" });

describe("RolloutSimulator", () => {
  afterEach(cleanup);

  it("is labelled an illustration and starts at 25 % with a live readout", () => {
    render(<RolloutSimulator />);
    expect(screen.getAllByText(/Illustration/).length).toBeGreaterThan(0);
    expect(readout().getAttribute("aria-live")).toBe("polite");
    expect(readout().textContent).toContain("At 25 %: 50 of 200 devices get the update.");
  });

  it("changes the readout when the slider moves", () => {
    render(<RolloutSimulator />);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(slider().getAttribute("aria-valuetext")).toBe("1 %");
    expect(readout().textContent).toContain("At 1 %: 2 of 200 devices get the update.");
    fireEvent.change(slider(), { target: { value: "4" } });
    expect(readout().textContent).toContain("At 100 %: 200 of 200 devices get the update.");
  });

  it("shows the guardrail pausing a bad update once enough devices have started it", () => {
    render(<RolloutSimulator />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Show a bad update" }));
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(screen.queryByText("Guardrail paused the rollout")).toBeNull();
    expect(readout().textContent).toContain("waits until 20 devices");
    fireEvent.change(slider(), { target: { value: "3" } });
    expect(screen.getByText("Guardrail paused the rollout")).toBeTruthy();
    expect(readout().textContent).toContain("paused the rollout at 25 %");
  });

  it("is deterministic and only ever adds devices as the percentage rises", () => {
    expect(simulate(25, true)).toEqual(simulate(25, true));
    expect(simulate(50, false).reached).toBeGreaterThan(simulate(25, false).reached);
    expect(simulate(100, true).reached).toBe(simulate(25, true).reached);
  });
});
