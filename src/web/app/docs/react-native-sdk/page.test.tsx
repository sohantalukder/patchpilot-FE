import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("React Native SDK docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["React Native SDK"]);
    for (const id of ["install", "native-setup", "javascript-api", "health-window", "fallback", "telemetry", "update-prompts"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("renders its diagrams and summary", () => {
    render(<Page />);
    expect(screen.getAllByRole("img", { name: "What happens to an update on a device" })).toHaveLength(2);
    expect(screen.getByRole("complementary", { name: "At a glance" })).toBeTruthy();
  });
});
