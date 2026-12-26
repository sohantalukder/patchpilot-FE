import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Kotlin Multiplatform SDK docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Kotlin Multiplatform SDK"]);
    for (const id of ["status", "install", "embedded-file", "api", "values", "refresh", "update-prompts", "limits"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("depends on the library from common code with the iOS targets", () => {
    render(<Page />);
    expect(document.getElementById("install")?.textContent).toContain("commonMain.dependencies");
    expect(document.getElementById("status")?.textContent).toContain("iosSimulatorArm64");
  });
});
