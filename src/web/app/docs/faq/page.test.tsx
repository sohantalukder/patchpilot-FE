import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("FAQ docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["FAQ"]);
    for (const id of ["store-rules", "what-changes", "offline", "who-publishes", "device-data", "cost", "expo", "other-frameworks", "self-host", "contact"]) {
      expect(document.getElementById(id)?.tagName).toBe("SECTION");
    }
  });
});
