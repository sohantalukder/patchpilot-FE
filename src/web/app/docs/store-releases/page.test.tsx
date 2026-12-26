import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Store releases docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Store releases"]);
    for (const id of ["overview", "google-play", "app-store-connect", "cli", "approvals", "saved-keys", "limits"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("names the least-privilege store roles and the manual first build", () => {
    render(<Page />);
    const play = document.getElementById("google-play")?.textContent ?? "";
    expect(play).toContain("upload its first build by hand");
    expect(play).toContain("Release apps to testing tracks");
    expect(play).toContain("Release to production, exclude devices, and use Play App Signing");
    const apple = document.getElementById("app-store-connect")?.textContent ?? "";
    for (const s of ["App Manager", "Developer", "check Apple's current role table"]) expect(apple).toContain(s);
  });

  it("shows the CLI commands, exit code 3 and what CLI-only mode can't enforce", () => {
    render(<Page />);
    const cli = document.getElementById("cli")?.textContent ?? "";
    for (const s of ["store upload --platform android --file app.aab --track internal", "store submit --platform ios --version 1.2.0 --build 45 --phased"]) expect(cli).toContain(s);
    expect(document.getElementById("approvals")?.textContent).toContain("exits with code 3");
    expect(document.getElementById("limits")?.textContent).toContain("Anyone who holds the store key can make the same change");
  });
});
