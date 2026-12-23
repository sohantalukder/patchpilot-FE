import { describe, expect, it } from "vitest";

import { inviteEmailError } from "./invite-email";

describe("inviteEmailError", () => {
  it("accepts one plain address", () => {
    expect(inviteEmailError(" ana@example.com ")).toBeUndefined();
  });

  it("rejects empty, lists, display names and missing domains", () => {
    expect(inviteEmailError("  ")).toBe("Enter the email address to invite.");
    expect(inviteEmailError("a@x.com, b@x.com")).toBeDefined();
    expect(inviteEmailError("Ana <ana@example.com>")).toBeDefined();
    expect(inviteEmailError("ana@localhost")).toBeDefined();
    expect(inviteEmailError(`${"a".repeat(310)}@example.com`)).toBeDefined();
  });
});
