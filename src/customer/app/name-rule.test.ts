import { describe, expect, it } from "vitest";

import { nameError } from "./name-rule";

describe("nameError", () => {
  it("accepts 1 to 100 characters after trimming", () => {
    expect(nameError("  Acme  ", "organization")).toBeUndefined();
    expect(nameError("a".repeat(100), "organization")).toBeUndefined();
  });

  it("counts characters, not UTF-16 units", () => {
    expect(nameError("🚀".repeat(100), "token")).toBeUndefined();
  });

  it("rejects empty, too long and control characters", () => {
    expect(nameError("   ", "organization")).toBe("Enter a name for the organization.");
    expect(nameError("   ", "token")).toBe("Enter a name for the token.");
    expect(nameError("a".repeat(101), "token")).toBe("Use 100 characters or fewer (101 now).");
    expect(nameError("Ac\tme", "token")).toBe("Remove tabs, line breaks and other control characters.");
  });
});
