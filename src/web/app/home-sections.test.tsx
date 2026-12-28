import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ArchitectureSection } from "./architecture-section";
import { RolloutSection } from "./rollout-section";

describe("home page visual sections", () => {
  afterEach(cleanup);

  it("shows the architecture under its own heading", () => {
    render(<ArchitectureSection />);
    expect(screen.getByRole("heading", { level: 2, name: /Your keys sign/ })).toBeTruthy();
    expect(document.querySelector("figure")).toBeTruthy();
  });

  it("shows the rollout simulator with its slider", () => {
    render(<RolloutSection />);
    expect(screen.getByRole("heading", { level: 2, name: /Start small/ })).toBeTruthy();
    expect(screen.getByRole("slider")).toBeTruthy();
  });
});
