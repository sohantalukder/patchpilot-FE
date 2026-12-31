import { Role, type App, type Organization } from "@patchpilot/api/customer";

import { hasCodeUpdates } from "./framework";
import { canManage, canReadBilling, canReadMonitoring } from "./permissions";
import { routes } from "./routes";

export type Tab = { href: string; label: string; active: boolean };

/**
 * The tabs under the top bar for where you are: an app's pages inside an app, the organization's pages inside an
 * organization (each only for roles that can use it), none on the organizations list. Updates, Releases and Runtimes
 * are React Native only, so `codeUpdates` false leaves them out; Insights and Store are for every app (ADR-0039).
 * Stability (ADR-0036) is for every app and every role but billing.
 */
export function contextTabs(orgId: string | undefined, appId: string | undefined, pathname: string, role: Role | undefined, codeUpdates = true): Tab[] {
  if (!orgId) return [];
  const under = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  if (appId) {
    const base = routes.app(orgId, appId);
    const page = (href: string, label: string, show = true): Tab[] => (show ? [{ href, label, active: under(href) }] : []);
    return [
      { href: base, label: "Overview", active: pathname === base },
      ...page(routes.appInsights(orgId, appId), "Insights"),
      ...page(routes.appStability(orgId, appId), "Stability", !role || canReadMonitoring(role)),
      ...page(routes.appDeployments(orgId, appId), "Deployments"),
      ...page(routes.appUpdates(orgId, appId), "Updates", codeUpdates),
      ...page(routes.appData(orgId, appId), "Data"),
      ...page(routes.appStore(orgId, appId), "Store"),
      ...page(routes.appReleases(orgId, appId), "Releases", codeUpdates),
      ...page(routes.appRuntimes(orgId, appId), "Runtimes", codeUpdates),
      ...page(routes.appKeys(orgId, appId), "Signing keys"),
    ];
  }
  const tab = (href: string, label: string, show = true): Tab[] => (show ? [{ href, label, active: pathname === href }] : []);
  return [
    ...tab(routes.org(orgId), "Overview"),
    ...tab(routes.tokens(orgId), "API tokens", !!role && canManage(role)),
    ...tab(routes.activity(orgId), "Activity", !!role && canManage(role)),
    // Settings opens on General, which every member has; Members and Billing live inside it.
    ...(role ? [{ href: routes.settings(orgId), label: "Settings", active: under(routes.settings(orgId)) }] : []),
    // Every member can ask for help; tickets open below the list, so the tab stays active there.
    { href: routes.support(orgId), label: "Support", active: under(routes.support(orgId)) },
  ];
}

/**
 * The Settings screens, nested under Settings in the sidebar: the organization first (General and Members for
 * everyone, Billing for those who read it, the rest for owners and admins), then your own Account and Security.
 */
export function settingsPages(orgId: string, pathname: string, role: Role | undefined): Tab[] {
  const manage = !!role && canManage(role);
  const page = (href: string, label: string, show: boolean): Tab[] => (show ? [{ href, label, active: pathname === href }] : []);
  return [
    ...page(routes.settings(orgId), "General", !!role),
    ...page(routes.members(orgId), "Members", !!role),
    ...page(routes.billing(orgId), "Billing", !!role && canReadBilling(role)),
    ...page(routes.settingsWebhooks(orgId), "Webhooks", manage),
    ...page(routes.settingsSupport(orgId), "Support access", manage),
    ...page(routes.settingsExport(orgId), "Data export", manage),
    ...page(routes.settingsNotifications(orgId), "Notifications", !!role),
    ...page(routes.settingsAccount(orgId), "Account", !!role),
    ...page(routes.settingsSecurity(orgId), "Security", !!role),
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
    if (hasCodeUpdates(a)) {
      out.push({ href: routes.appUpdates(current.id, a.id), label: `${a.name} · Updates`, group: "Apps" });
      out.push({ href: routes.appReleases(current.id, a.id), label: `${a.name} · Releases`, group: "Apps" });
    }
    out.push({ href: routes.appData(current.id, a.id), label: `${a.name} · Data`, group: "Apps" });
    out.push({ href: routes.appStore(current.id, a.id), label: `${a.name} · Store`, group: "Apps" });
    if (canReadMonitoring(current.myRole)) {
      out.push({ href: routes.appStability(current.id, a.id), label: `${a.name} · Stability`, group: "Apps" });
      out.push({ href: routes.appInstallations(current.id, a.id), label: `${a.name} · Sessions and devices`, group: "Apps" });
    }
  }
  for (const t of contextTabs(current.id, undefined, "", current.myRole).slice(1)) {
    if (t.label !== "Settings") out.push({ href: t.href, label: `${current.name} · ${t.label}`, group: "Pages" });
  }
  for (const t of settingsPages(current.id, "", current.myRole)) {
    out.push({ href: t.href, label: `${current.name} · Settings · ${t.label}`, group: "Pages" });
  }
  return out;
}

/** Destinations whose label contains every word typed, case-insensitively. */
export function matching(all: Destination[], query: string): Destination[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return all.filter((d) => words.every((w) => d.label.toLowerCase().includes(w)));
}
