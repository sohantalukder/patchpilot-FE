import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Flutter SDK docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Flutter SDK"]);
    for (const id of ["status", "install", "embedded-file", "api", "values", "refresh", "update-prompts", "limits"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("points to Support for the plugin and uses the shared instance", () => {
    render(<Page />);
    expect(screen.getByText("Getting the plugin")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Support" }).getAttribute("href")).toBe("/support");
    expect(document.getElementById("api")?.textContent).toContain("PatchPilotData.instance");
    expect(document.getElementById("install")?.textContent).toContain("path: ../patchpilot-BE/sdk/flutter/patchpilot_data");
  });
});
