import { Role } from "@patchpilot/api/customer";

/*
 * The API's store permissions (ADR-0031 amendment §3), mirrored only to decide which controls to show. The API
 * enforces them; a shown control can still be refused.
 */

/** Owners, admins and release managers queue store actions (store.manage). */
export function canManageStore(role: Role | undefined): boolean {
  return role === Role.OWNER || role === Role.ADMIN || role === Role.RELEASE_MANAGER;
}

/** Owners and admins save, replace and remove a store key (store.connect). */
export function canConnectStore(role: Role | undefined): boolean {
  return role === Role.OWNER || role === Role.ADMIN;
}

/** Owners, admins and approvers decide production store actions (store.approve). */
export function canApproveStore(role: Role | undefined): boolean {
  return role === Role.OWNER || role === Role.ADMIN || role === Role.APPROVER;
}

/** Only owners turn the production approval rule on or off. */
export function canSetStoreApproval(role: Role | undefined): boolean {
  return role === Role.OWNER;
}
