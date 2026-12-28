import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PageIntro } from "./page-intro";

describe("PageIntro", () => {
  afterEach(cleanup);

  it("renders the title as an h1 with its summary", () => {
    render(
      <PageIntro eyebrow="Compare" title="Title">
        <p>Summary.</p>
      </PageIntro>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Title" })).toBeTruthy();
    expect(screen.getByText("Summary.")).toBeTruthy();
  });
});
