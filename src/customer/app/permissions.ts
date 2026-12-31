import { Role } from "@patchpilot/api/customer";

const ordered = [Role.OWNER, Role.ADMIN, Role.DEVELOPER, Role.RELEASE_MANAGER, Role.APPROVER, Role.QA, Role.VIEWER, Role.BILLING];

/*
 * Mirrors the API's role rules (docs/security/p2-3-organizations.md) only to
 * decide which controls to show. The API enforces them; a shown control can
 * still be refused.
 */

/** Owners and admins manage the organization, its members and invitations. */
export function canManage(role: Role): boolean {
  return role === Role.OWNER || role === Role.ADMIN;
}

/** Owners, admins and billing members see the plan, usage and invoices. */
export function canReadBilling(role: Role): boolean {
  return role === Role.OWNER || role === Role.ADMIN || role === Role.BILLING;
}

/** Owners and billing members buy, change and manage the subscription. */
export function canManageBilling(role: Role): boolean {
  return role === Role.OWNER || role === Role.BILLING;
}

/** Every role but billing reads an app's monitoring setup, issues and logs (monitoring.read, ADR-0036). */
export function canReadMonitoring(role: Role): boolean {
  return role !== Role.BILLING;
}

/** Owners, admins, developers and release managers resolve, ignore and reopen issues (issues.manage, ADR-0036). */
export function canManageIssues(role: Role): boolean {
  return role === Role.OWNER || role === Role.ADMIN || role === Role.DEVELOPER || role === Role.RELEASE_MANAGER;
}

/** Owners, admins and developers see user ID hashes and find installations by one (monitoring.sensitive); each read is audited. */
export function canReadSensitiveMonitoring(role: Role): boolean {
  return role === Role.OWNER || role === Role.ADMIN || role === Role.DEVELOPER;
}

/** Owners and admins delete an installation's monitoring records (apps.manage). */
export function canDeleteMonitoringRecords(role: Role): boolean {
  return canManage(role);
}

/** Roles the caller may give or take: owners any, admins any but owner, others none. */
export function assignableRoles(myRole: Role): Role[] {
  if (myRole === Role.OWNER) return ordered;
  if (myRole === Role.ADMIN) return ordered.filter((r) => r !== Role.OWNER);
  return [];
}

/** Roles an invitation can carry: never owner. */
export function invitableRoles(myRole: Role): Role[] {
  return assignableRoles(myRole).filter((r) => r !== Role.OWNER);
}
