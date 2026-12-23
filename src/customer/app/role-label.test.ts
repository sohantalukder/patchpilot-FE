import { Role } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { roleLabel } from "./role-label";

describe("roleLabel", () => {
  it("names known roles", () => {
    expect(roleLabel(Role.OWNER)).toBe("Owner");
    expect(roleLabel(Role.RELEASE_MANAGER)).toBe("Release manager");
  });

  it("does not break on a role added by a newer API", () => {
    expect(roleLabel(99 as Role)).toBe("Unknown role");
  });
});
