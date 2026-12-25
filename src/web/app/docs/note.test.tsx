import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Note } from "./note";

describe("Note", () => {
  afterEach(cleanup);

  it("shows its title and body as a complementary aside", () => {
    render(<Note title="Not published yet">Build it from source.</Note>);
    const aside = screen.getByRole("complementary");
    expect(aside.textContent).toContain("Not published yet");
    expect(aside.textContent).toContain("Build it from source.");
  });
});
