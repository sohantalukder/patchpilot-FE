import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("CLI docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["CLI"]);
    for (const id of ["login", "logout", "init", "doctor", "status", "release-register", "embed", "bundle", "keys", "root", "sign", "update", "deploy", "data", "store", "ui", "symbols", "monitor", "version"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("documents the deploy subcommands and their flags", () => {
    render(<Page />);
    const deploy = document.getElementById("deploy")?.textContent ?? "";
    for (const s of ["deploy create", "deploy step", "deploy sign", "pause|resume", "--max-percent", "--withdraw"]) expect(deploy).toContain(s);
  });

  it("documents the data commands and data deployments", () => {
    render(<Page />);
    const data = document.getElementById("data")?.textContent ?? "";
    for (const s of ["data schema create", "data pull", "data push", "data sign <revision number> --key <content key>", "data resource add"]) expect(data).toContain(s);
    expect(document.getElementById("deploy")?.textContent).toContain("deploy create --track data --revision <n>");
  });

  it("documents the store commands and the approval exit code", () => {
    render(<Page />);
    const store = document.getElementById("store")?.textContent ?? "";
    for (const s of ["store upload --platform android --file app.aab", "store promote", "store submit --platform ios", "store rollout", "exits with code 3", "--request <id>"]) expect(store).toContain(s);
  });
});
