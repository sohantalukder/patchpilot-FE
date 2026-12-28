import { describe, expect, it } from "vitest";

import { docMetadata } from "./doc-metadata";

describe("docMetadata", () => {
  it("titles, describes and canonicalises a page from the nav", () => {
    const m = docMetadata("/docs/concepts");
    expect(m.title).toBe("Concepts · Docs");
    expect(m.description).toContain("words the console");
    expect(m.alternates?.canonical).toBe("/docs/concepts");
  });

  it("uses a longer description when the page gives one", () => {
    expect(docMetadata("/docs/cli", "Every command.").description).toBe("Every command.");
  });

  it("refuses a page that is not in the nav", () => {
    expect(() => docMetadata("/docs/nope")).toThrow();
  });
});
