import { describe, expect, it } from "vitest";

import Page from "./page";

describe("Contact page", () => {
  it("permanently redirects to the form on the support page", () => {
    let digest = "";
    try {
      Page();
    } catch (e) {
      digest = (e as { digest?: string }).digest ?? "";
    }
    expect(digest).toContain("/support#contact-form");
    expect(digest).toContain("308");
  });
});
