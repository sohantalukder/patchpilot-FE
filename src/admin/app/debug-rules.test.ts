import { describe, expect, it } from "vitest";

import { prettyBody } from "./debug-rules";

describe("prettyBody", () => {
  it("indents JSON and leaves anything else alone", () => {
    expect(prettyBody('{"a":1}')).toBe('{\n  "a": 1\n}');
    expect(prettyBody("[binary 3 bytes]")).toBe("[binary 3 bytes]");
    expect(prettyBody("")).toBe("");
  });
});
