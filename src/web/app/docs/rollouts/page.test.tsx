import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Rollouts and health docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Rollouts and health"]);
    for (const id of ["channels", "approvals", "steps", "guardrails", "health"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("shows the rollout illustration in signed steps and the state diagram under pause and withdraw", () => {
    render(<Page />);
    expect(document.getElementById("steps")?.querySelector("input[type=range]")).toBeTruthy();
    expect(document.getElementById("pause-withdraw")?.querySelectorAll("svg[role=img]")).toHaveLength(2);
  });
});
