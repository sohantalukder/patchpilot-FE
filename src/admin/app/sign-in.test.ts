import { describe, expect, it } from "vitest";

import { staffSignInHref } from "./sign-in";

describe("staffSignInHref", () => {
  it("returns to the page", () => {
    expect(staffSignInHref("/")).toBe("/api/v1/auth/login?returnTo=%2F");
  });

  it("asks for a fresh login for step-up", () => {
    expect(staffSignInHref("/", true)).toBe("/api/v1/auth/login?returnTo=%2F&reauth=true");
  });
});
