import { StaffRole } from "@patchpilot/api/admin";
import { describe, expect, it } from "vitest";

import { staffRoleLabel, staffRoles } from "./staff-role-label";

describe("staffRoleLabel", () => {
  it("names every grantable role", () => {
    expect(staffRoles.map(staffRoleLabel)).toEqual(["Support", "Billing", "Operations", "Security", "Staff admin"]);
  });

  it("does not break on a role added by a newer API", () => {
    expect(staffRoleLabel(42 as StaffRole)).toBe("Unknown role");
  });
});
