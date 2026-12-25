import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Signing and keys docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Signing and keys"]);
    for (const id of ["two-keys", "roots", "server", "rotation", "lost-keys"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });
});
