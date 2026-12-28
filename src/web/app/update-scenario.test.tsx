import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { UpdateScenario } from "./update-scenario";

describe("UpdateScenario", () => {
  afterEach(cleanup);

  it("walks one update from check to verified, with the drawing hidden from assistive tech", () => {
    const { container } = render(<UpdateScenario />);
    const drawing = container.querySelector(".scn")!;
    expect(drawing.getAttribute("aria-hidden")).toBe("true");
    for (const step of ["Checking for updates", "Downloading update 8c21e0", "Content key signature", "Rollout step signature", "Update verified"]) {
      expect(drawing.textContent).toContain(step);
    }
  });

  it("pauses and plays the loop", () => {
    const { container } = render(<UpdateScenario />);
    const toggle = screen.getByRole("button", { name: "Pause animation" });
    fireEvent.click(toggle);
    expect(container.querySelector(".scn")!.hasAttribute("data-paused")).toBe(true);
    expect(screen.getByRole("button", { name: "Play animation" })).toBeTruthy();
  });
});
