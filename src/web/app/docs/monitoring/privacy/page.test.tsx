import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Page from "./page";

describe("Monitoring privacy and retention docs page", () => {
  afterEach(cleanup);

  it("has its title as the only h1 and every section anchor", () => {
    render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Monitoring privacy and retention"]);
    for (const id of ["consent", "not-sent", "redaction", "scrubbing", "masking", "ids", "access", "retention", "deletion"]) expect(document.getElementById(id)?.tagName).toBe("SECTION");
  });

  it("never stores the IP address and keeps replays 14 days", () => {
    render(<Page />);
    expect(document.getElementById("not-sent")?.textContent).toContain("IP address");
    expect(document.getElementById("retention")?.textContent).toContain("14 days");
  });
});
