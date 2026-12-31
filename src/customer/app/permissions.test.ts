import { Role } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { assignableRoles, canDeleteMonitoringRecords, canManage, canManageBilling, canManageIssues, canReadBilling, canReadMonitoring, canReadSensitiveMonitoring, invitableRoles } from "./permissions";

describe("permissions", () => {
  it("lets only owners and admins manage", () => {
    expect(canManage(Role.OWNER)).toBe(true);
    expect(canManage(Role.ADMIN)).toBe(true);
    expect(canManage(Role.DEVELOPER)).toBe(false);
    expect(canManage(Role.UNSPECIFIED)).toBe(false);
  });

  it("matches the API's billing roles", () => {
    expect([Role.OWNER, Role.ADMIN, Role.BILLING].every(canReadBilling)).toBe(true);
    expect(canReadBilling(Role.DEVELOPER) || canReadBilling(Role.APPROVER)).toBe(false);
    expect(canManageBilling(Role.OWNER) && canManageBilling(Role.BILLING)).toBe(true);
    expect(canManageBilling(Role.ADMIN)).toBe(false);
  });

  it("matches the API's monitoring roles", () => {
    const all = [Role.OWNER, Role.ADMIN, Role.DEVELOPER, Role.RELEASE_MANAGER, Role.APPROVER, Role.QA, Role.VIEWER, Role.BILLING];
    const allowed = (can: (r: Role) => boolean) => all.filter(can);
    expect(allowed(canReadMonitoring)).toEqual(all.slice(0, 7));
    expect(allowed(canManageIssues)).toEqual([Role.OWNER, Role.ADMIN, Role.DEVELOPER, Role.RELEASE_MANAGER]);
    expect(allowed(canReadSensitiveMonitoring)).toEqual([Role.OWNER, Role.ADMIN, Role.DEVELOPER]);
    expect(allowed(canDeleteMonitoringRecords)).toEqual([Role.OWNER, Role.ADMIN]);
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
