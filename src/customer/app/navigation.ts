import { Role, type App, type Organization } from "@patchpilot/api/customer";

import { canManage, canReadBilling } from "./permissions";
import { routes } from "./routes";

export type Tab = { href: string; label: string; active: boolean };

/**
 * The tabs under the top bar for where you are: an app's pages inside an app, the organization's pages inside an
 * organization (each only for roles that can use it), none on the organizations list.
 */
export function contextTabs(orgId: string | undefined, appId: string | undefined, pathname: string, role: Role | undefined): Tab[] {
  if (!orgId) return [];
  const under = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  if (appId) {
    const base = routes.app(orgId, appId);
    return [
      { href: base, label: "Overview", active: pathname === base },
      { href: routes.appDeployments(orgId, appId), label: "Deployments", active: under(routes.appDeployments(orgId, appId)) },
      { href: routes.appUpdates(orgId, appId), label: "Updates", active: under(routes.appUpdates(orgId, appId)) },
      { href: routes.appData(orgId, appId), label: "Data", active: under(routes.appData(orgId, appId)) },
      { href: routes.appReleases(orgId, appId), label: "Releases", active: under(routes.appReleases(orgId, appId)) },
      { href: routes.appRuntimes(orgId, appId), label: "Runtimes", active: under(routes.appRuntimes(orgId, appId)) },
      { href: routes.appKeys(orgId, appId), label: "Signing keys", active: under(routes.appKeys(orgId, appId)) },
    ];
  }
  const tab = (href: string, label: string, show = true): Tab[] => (show ? [{ href, label, active: pathname === href }] : []);
  return [
    ...tab(routes.org(orgId), "Overview"),
    ...tab(routes.members(orgId), "Members"),
    ...tab(routes.billing(orgId), "Billing", !!role && canReadBilling(role)),
    ...tab(routes.tokens(orgId), "API tokens", !!role && canManage(role)),
    ...tab(routes.activity(orgId), "Activity", !!role && canManage(role)),
    ...tab(routes.settings(orgId), "Settings", !!role && canManage(role)),
    // Every member can ask for help; tickets open below the list, so the tab stays active there.
    { href: routes.support(orgId), label: "Support", active: under(routes.support(orgId)) },
  ];
}

/** Roles that approve deployments on protected channels, so the approvals inbox is theirs. */
export function canApprove(role: Role | undefined): boolean {
  return role === Role.OWNER || role === Role.ADMIN || role === Role.APPROVER;
}

export type Destination = { href: string; label: string; group: "Organizations" | "Apps" | "Pages" };

/** Everywhere the command palette can jump to from the current organization. */
export function destinations(orgs: Organization[], current: Organization | undefined, apps: App[]): Destination[] {
  const out: Destination[] = orgs.map((o) => ({ href: routes.org(o.id), label: o.name, group: "Organizations" }));
  if (!current) return out;
  for (const a of apps) {
    out.push({ href: routes.app(current.id, a.id), label: a.name, group: "Apps" });
    out.push({ href: routes.appDeployments(current.id, a.id), label: `${a.name} · Deployments`, group: "Apps" });
    out.push({ href: routes.appUpdates(current.id, a.id), label: `${a.name} · Updates`, group: "Apps" });
    out.push({ href: routes.appReleases(current.id, a.id), label: `${a.name} · Releases`, group: "Apps" });
  }
  for (const t of contextTabs(current.id, undefined, "", current.myRole).slice(1)) {
    out.push({ href: t.href, label: `${current.name} · ${t.label}`, group: "Pages" });
  }
  return out;
}

/** Destinations whose label contains every word typed, case-insensitively. */
export function matching(all: Destination[], query: string): Destination[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return all.filter((d) => words.every((w) => d.label.toLowerCase().includes(w)));
}
