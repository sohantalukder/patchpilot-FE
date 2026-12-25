import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DocPage } from "./doc-page";

describe("DocPage", () => {
  afterEach(cleanup);

  it("titles the page from the nav and links to its neighbours", () => {
    render(
      <DocPage href="/docs/concepts">
        <p>Body</p>
      </DocPage>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Concepts" })).toBeTruthy();
    const pager = within(screen.getByRole("navigation", { name: "Previous and next page" }));
    expect(pager.getByRole("link", { name: /Previous:\s*Quickstart/ }).getAttribute("href")).toBe("/docs/quickstart");
    expect(pager.getByRole("link", { name: /Next:\s*CLI/ }).getAttribute("href")).toBe("/docs/cli");
  });

  it("has only a next link on the first page and only a previous link on the last", () => {
    render(<DocPage href="/docs">x</DocPage>);
    expect(screen.queryByRole("link", { name: /Previous/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Next:\s*Quickstart/ })).toBeTruthy();
    cleanup();
    render(<DocPage href="/docs/support">x</DocPage>);
    expect(screen.queryByRole("link", { name: /Next/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Previous:\s*Plans and billing/ })).toBeTruthy();
  });
});
