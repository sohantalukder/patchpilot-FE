import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CheckedNote } from "./compare-table";

describe("CheckedNote", () => {
  afterEach(cleanup);

  it("shows the check date and links each source", () => {
    render(<CheckedNote sources={[{ label: "Docs", href: "https://example.com/docs" }]} />);
    expect(screen.getByText(/Checked 28 December 2026/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Docs" }).getAttribute("href")).toBe("https://example.com/docs");
  });
});
