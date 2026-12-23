import { Role } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { assignableRoles, canManage, invitableRoles } from "./permissions";

describe("permissions", () => {
  it("lets only owners and admins manage", () => {
    expect(canManage(Role.OWNER)).toBe(true);
    expect(canManage(Role.ADMIN)).toBe(true);
    expect(canManage(Role.DEVELOPER)).toBe(false);
    expect(canManage(Role.UNSPECIFIED)).toBe(false);
  });

  it("only owners assign the owner role", () => {
    expect(assignableRoles(Role.OWNER)).toContain(Role.OWNER);
    expect(assignableRoles(Role.ADMIN)).not.toContain(Role.OWNER);
    expect(assignableRoles(Role.ADMIN)).toContain(Role.ADMIN);
    expect(assignableRoles(Role.VIEWER)).toEqual([]);
  });

  it("never invites as owner", () => {
    expect(invitableRoles(Role.OWNER)).not.toContain(Role.OWNER);
    expect(invitableRoles(Role.OWNER)).toContain(Role.VIEWER);
  });
});
