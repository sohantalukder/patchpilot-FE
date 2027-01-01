import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Set up monitoring docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Set up monitoring"]);
    for (const id of ["before", "embedded-file", "consent", "react-native", "flutter", "android", "ios", "calls"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("writes the embedded file with the CLI and starts with consent pending", () => {
    render(<Page />);
    expect(document.getElementById("embedded-file")?.textContent).toContain("patchpilot monitor embed");
    expect(document.getElementById("consent")?.textContent).toContain("pending");
  });
});
