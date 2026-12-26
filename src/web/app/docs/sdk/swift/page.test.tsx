import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Swift SDK docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Swift SDK"]);
    for (const id of ["status", "install", "embedded-file", "api", "values", "refresh", "update-prompts", "limits"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("configures the shared instance and installs from a local package", () => {
    render(<Page />);
    expect(document.getElementById("api")?.textContent).toContain("try PatchPilotData.shared.configure()");
    expect(document.getElementById("install")?.textContent).toContain(`.package(path: "../patchpilot-BE/sdk/swift")`);
  });
});
