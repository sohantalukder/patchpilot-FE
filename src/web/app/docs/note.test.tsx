import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Note } from "./note";

describe("Note", () => {
  afterEach(cleanup);

  it("shows its title and body as a complementary aside", () => {
    render(<Note title="Getting the CLI">Build it from source.</Note>);
    const aside = screen.getByRole("complementary");
    expect(aside.textContent).toContain("Getting the CLI");
    expect(aside.textContent).toContain("Build it from source.");
    expect(aside.textContent).toContain("Note:");
  });

  it("names a caution for screen readers and gives it the warning colour", () => {
    render(
      <Note tone="caution" title="Use test keys first">
        Production keys are permanent.
      </Note>,
    );
    const aside = screen.getByRole("complementary");
    expect(aside.textContent).toContain("Caution:");
    expect(aside.className).toContain("border-warning");
  });
});
