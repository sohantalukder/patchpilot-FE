import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DeploymentStates } from "./deployment-states";

const states = ["awaiting_approval", "approved", "rejected", "active", "paused", "withdrawn", "superseded"];

describe("DeploymentStates", () => {
  afterEach(cleanup);

  it("draws every state in both layouts as labelled images", () => {
    render(<DeploymentStates />);
    const svgs = screen.getAllByRole("img", { name: "Deployment states" });
    expect(svgs).toHaveLength(2);
    for (const svg of svgs) for (const s of states) expect(svg.textContent).toContain(s);
  });

  it("has a text version covering every state and the staff hold", () => {
    const { container } = render(<DeploymentStates />);
    const list = container.querySelector("details ul")!;
    for (const s of states) expect(list.textContent).toContain(s);
    expect(list.textContent).toMatch(/staff can hold/);
  });
});
