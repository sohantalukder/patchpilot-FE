import type { DeploymentStep } from "@patchpilot/api/customer";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { StepTrack } from "./step-track";

afterEach(cleanup);

const step = (generation: number, basisPoints: number, published: boolean, action = "rollout") =>
  ({ id: `s${generation}`, generation: BigInt(generation), action, basisPoints, published }) as DeploymentStep;

describe("StepTrack", () => {
  it("marks the latest signed step current and later ones unsigned, on one scale", () => {
    render(<StepTrack steps={[step(1, 500, true), step(2, 2500, true), step(3, 5000, false)]} maxBasisPoints={5000} />);
    const rows = within(screen.getByRole("list", { name: "Rollout steps" })).getAllByRole("listitem");
    expect(rows.map((r) => r.textContent)).toEqual(["Approvedup to 50%", "5% g1Signed", "25% g2Current", "50% g3Unsigned"]);
  });

  it("says when there are no steps and shows a pending withdrawal", () => {
    render(<StepTrack steps={[step(4, 10000, false, "withdraw")]} maxBasisPoints={2500} />);
    expect(screen.getByText("No rollout steps yet.")).toBeTruthy();
    expect(screen.getByText("Withdraw")).toBeTruthy();
    expect(screen.getByText("Unsigned")).toBeTruthy();
  });
});
