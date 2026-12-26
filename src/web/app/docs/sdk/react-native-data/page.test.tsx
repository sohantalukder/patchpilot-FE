import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("React Native data SDK docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["React Native data SDK"]);
    for (const id of ["status", "install", "embedded-file", "api", "limits"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("embeds the file where each platform reads it and lists the JS API", () => {
    render(<Page />);
    const embedded = document.getElementById("embedded-file")?.textContent;
    expect(embedded).toContain("--out android/app/src/main/assets/PatchPilotData.embedded.json");
    expect(embedded).toContain("ios/<AppName>/PatchPilotData.embedded.json");
    const api = document.getElementById("api")?.textContent;
    for (const fn of ["getJson(key)", "flag(key, attributes?)", "resource(path)", "revisionId()", "refresh()", "addChangeListener(fn)"]) expect(api).toContain(fn);
  });
});
