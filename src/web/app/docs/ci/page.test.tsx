import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("GitHub Actions docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["GitHub Actions"]);
    for (const id of ["how-it-works", "tokens", "environments", "workflow", "hardening", "rotation", "leaks"])
      expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("pins every action to a full commit SHA and keeps the GitHub token read-only", () => {
    render(<Page />);
    const yaml = screen.getByText(/name: PatchPilot update/).textContent ?? "";
    const uses = yaml.match(/uses: \S+/g) ?? [];
    expect(uses.length).toBeGreaterThan(0);
    for (const u of uses) expect(u).toMatch(/@[0-9a-f]{40}$/);
    expect(yaml).toContain("permissions:\n  contents: read");
    expect(yaml).not.toContain("pull_request_target");
    expect(yaml).toContain("${{ secrets.PATCHPILOT_BUILD_TOKEN }}");
  });

  it("renders its diagrams and summary", () => {
    render(<Page />);
    expect(screen.getAllByRole("img", { name: "The CI pipeline, split by key" })).toHaveLength(2);
    expect(screen.getByRole("complementary", { name: "At a glance" })).toBeTruthy();
  });
});
