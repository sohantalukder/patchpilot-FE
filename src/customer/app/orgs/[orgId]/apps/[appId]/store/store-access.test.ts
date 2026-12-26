import { Role } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { canApproveStore, canConnectStore, canManageStore, canSetStoreApproval } from "./store-access";

const all = [Role.OWNER, Role.ADMIN, Role.DEVELOPER, Role.RELEASE_MANAGER, Role.APPROVER, Role.QA, Role.VIEWER, Role.BILLING];
const who = (can: (r: Role) => boolean) => all.filter(can);

describe("store access", () => {
  it("mirrors the API's role matrix", () => {
    expect(who(canManageStore)).toEqual([Role.OWNER, Role.ADMIN, Role.RELEASE_MANAGER]);
    expect(who(canConnectStore)).toEqual([Role.OWNER, Role.ADMIN]);
    expect(who(canApproveStore)).toEqual([Role.OWNER, Role.ADMIN, Role.APPROVER]);
    expect(who(canSetStoreApproval)).toEqual([Role.OWNER]);
  });

  it("shows nothing while the role is unknown", () => {
    expect(canManageStore(undefined) || canConnectStore(undefined) || canApproveStore(undefined) || canSetStoreApproval(undefined)).toBe(false);
  });
});
