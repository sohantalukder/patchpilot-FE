import { describe, expect, it } from "vitest";

import { actionLabel } from "./activity-rules";

describe("actionLabel", () => {
  it("turns action keys into words", () => {
    expect(actionLabel("support.approve")).toBe("Support approve");
    expect(actionLabel("member.role_change")).toBe("Member role change");
    expect(actionLabel("")).toBe("");
  });
});
