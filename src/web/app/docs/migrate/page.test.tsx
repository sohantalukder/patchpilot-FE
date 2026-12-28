import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Migrate docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Migrate from CodePush or Expo"]);
    for (const id of ["before-you-start", "codepush-mapping", "codepush-steps", "cut-over", "expo-updates", "what-is-missing"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("maps the CodePush release command to the PatchPilot CLI", () => {
    render(<Page />);
    expect(screen.getByText("appcenter codepush release-react")).toBeTruthy();
  });
});
