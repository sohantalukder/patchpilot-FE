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
    expect(pager.getByRole("link", { name: /Next:\s*FAQ/ }).getAttribute("href")).toBe("/docs/faq");
  });

  it("has only a next link on the first page and only a previous link on the last", () => {
    render(<DocPage href="/docs">x</DocPage>);
    expect(screen.queryByRole("link", { name: /Previous/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Next:\s*Get started/ })).toBeTruthy();
    cleanup();
    render(<DocPage href="/docs/security">x</DocPage>);
    expect(screen.queryByRole("link", { name: /Next/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Previous:\s*Support/ })).toBeTruthy();
  });

  it("uses a custom header in place of the nav title and summary", () => {
    render(
      <DocPage href="/docs" header={<h1>Custom title</h1>}>
        x
      </DocPage>,
    );
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Custom title"]);
    expect(screen.queryByText("What PatchPilot does, what it does not do, and how the pieces fit together.")).toBeNull();
  });
});
