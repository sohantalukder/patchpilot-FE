import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("CLI docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["CLI"]);
    for (const id of ["login", "logout", "init", "doctor", "status", "release-register", "embed", "bundle", "keys", "root", "sign", "update", "deploy", "version"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("documents the deploy subcommands and their flags", () => {
    render(<Page />);
    const deploy = document.getElementById("deploy")?.textContent ?? "";
    for (const s of ["deploy create", "deploy step", "deploy sign", "pause|resume", "--max-percent", "--withdraw"]) expect(deploy).toContain(s);
  });
});
