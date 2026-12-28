import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Support docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Support"]);
    for (const id of ["status", "no-account", "tickets", "discord", "report"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("points to tickets in the console and says plainly there is no Discord server", () => {
    render(<Page />);
    expect(document.getElementById("tickets")?.textContent).toContain("New ticket");
    expect(document.getElementById("issues")).toBeNull();
    expect(document.getElementById("discord")?.textContent).toContain("no PatchPilot Discord server");
  });
});
