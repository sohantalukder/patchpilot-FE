import { describe, expect, it } from "vitest";

import { organizationNameError } from "./organization-name";

describe("organizationNameError", () => {
  it("accepts 1 to 100 characters after trimming", () => {
    expect(organizationNameError("  Acme  ")).toBeUndefined();
    expect(organizationNameError("a".repeat(100))).toBeUndefined();
  });

  it("counts characters, not UTF-16 units", () => {
    expect(organizationNameError("🚀".repeat(100))).toBeUndefined();
  });

  it("rejects empty, too long and control characters", () => {
    expect(organizationNameError("   ")).toBe("Enter a name for the organization.");
    expect(organizationNameError("a".repeat(101))).toBe("Use 100 characters or fewer (101 now).");
    expect(organizationNameError("Ac\tme")).toBe("Remove tabs, line breaks and other control characters.");
  });
});
