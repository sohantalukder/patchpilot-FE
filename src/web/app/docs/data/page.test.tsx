import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Remote config and flags docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Remote config and flags"]);
    for (const id of ["overview", "schemas", "revisions", "flags", "resources", "screens", "signing", "deploying", "console", "limits", "not-supported"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("signs revisions with the content key and deploys them on the data track", () => {
    render(<Page />);
    expect(document.getElementById("revisions")?.textContent).toContain("patchpilot data sign <n> --key <content key>");
    expect(document.getElementById("deploying")?.textContent).toContain("patchpilot deploy create --track data --revision 4");
    expect(document.getElementById("not-supported")?.textContent).toContain("never put secrets in config");
  });
});
