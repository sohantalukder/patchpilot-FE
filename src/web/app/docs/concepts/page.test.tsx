import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Concepts docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Concepts"]);
    for (const id of ["organizations", "roles", "apps", "runtimes", "releases", "updates", "channels", "deployments", "rollout-percentages", "approvals", "pause-resume-withdraw", "rollback"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });
});
