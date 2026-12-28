import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("API docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["API"]);
    for (const id of ["overview", "authentication", "scopes", "endpoints", "errors", "rate-limits", "openapi", "delivery", "signed-answers", "events", "protocol-spec", "dashboard-rpc"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("lists the device update check", () => {
    render(<Page />);
    expect(screen.getByText("POST /v1/check")).toBeTruthy();
  });
});
