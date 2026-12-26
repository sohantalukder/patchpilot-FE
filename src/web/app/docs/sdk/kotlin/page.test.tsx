import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Kotlin SDK docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Kotlin SDK"]);
    for (const id of ["status", "install", "embedded-file", "api", "values", "refresh", "update-prompts", "limits"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("ships the embedded file in the Android assets and reads with a caller default", () => {
    render(<Page />);
    expect(document.getElementById("embedded-file")?.textContent).toContain("PatchPilotData.embedded.json in src/main/assets/");
    expect(document.getElementById("api")?.textContent).toContain(`data.string("home.title", "Welcome")`);
  });
});
