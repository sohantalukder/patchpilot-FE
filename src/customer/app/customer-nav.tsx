"use client";

import { Initial } from "@patchpilot/ui/initial";
import { LogoMark } from "@patchpilot/ui/brand";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
} from "@patchpilot/ui/components/sidebar";
import { useQuery } from "@tanstack/react-query";
import { Building2, KeyRound, LayoutGrid, Settings, Users } from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import type { ComponentType } from "react";

import { OrgSwitcher } from "./org-switcher";
import { listOrganizations, organizationsKey } from "./organization-list-query";
import { getApp, listApps, orgKeys } from "./orgs/[orgId]/queries";
import { canManage } from "./permissions";
import { routes } from "./routes";

export type Tab = { href: string; label: string; active: boolean };
type Item = Tab & { icon: ComponentType<{ className?: string }> };

function useNav() {
  const { orgId, appId } = useParams<{ orgId?: string; appId?: string }>();
  const pathname = usePathname();
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const current = orgs.data?.find((o) => o.id === orgId);
  return { orgId, appId, pathname, orgs, current };
}

function NavItems({ items }: { items: Item[] }) {
  return (
    <SidebarMenu>
      {items.map((i) => (
        <SidebarMenuItem key={i.href}>
          <SidebarMenuButton asChild isActive={i.active} className="h-9">
            <Link href={i.href} aria-current={i.active ? "page" : undefined}>
              <i.icon />
              <span>{i.label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

/** Top of the sidebar: the brand, always, linking home. */
export function CustomerSidebarHeader() {
  return (
    <Link href={routes.home} className="flex items-center gap-2 rounded-md px-2 py-1.5 font-semibold tracking-tight">
      <LogoMark />
      PatchPilot
    </Link>
  );
}

/** Sidebar navigation: home, the organization's pages, then its apps. */
export function CustomerSidebar() {
  const { orgId, appId, pathname, orgs, current } = useNav();
  const apps = useQuery({ queryKey: orgKeys.apps(orgId ?? ""), queryFn: () => listApps(orgId!), enabled: !!orgId });
  const home: Item = { href: routes.home, label: "Organizations", icon: Building2, active: pathname === routes.home };
  if (!orgId) {
    return (
      <SidebarGroup>
        <NavItems items={[home]} />
      </SidebarGroup>
    );
  }
  const manage = current ? canManage(current.myRole) : false;
  const items: Item[] = [
    { href: routes.org(orgId), label: "Apps", icon: LayoutGrid, active: pathname === routes.org(orgId) },
    { href: routes.members(orgId), label: "Members", icon: Users, active: pathname === routes.members(orgId) },
    ...(manage
      ? [
          { href: routes.tokens(orgId), label: "API tokens", icon: KeyRound, active: pathname === routes.tokens(orgId) },
          { href: routes.settings(orgId), label: "Settings", icon: Settings, active: pathname === routes.settings(orgId) },
        ]
      : []),
  ];
  return (
    <>
      <SidebarGroup>
        <OrgSwitcher orgs={orgs.data ?? []} current={current} />
        <NavItems items={items} />
      </SidebarGroup>
      <SidebarGroup>
        <SidebarGroupLabel className="text-sidebar-muted">Apps</SidebarGroupLabel>
        <SidebarMenu>
          {apps.isPending
            ? [0, 1].map((i) => (
                <SidebarMenuItem key={i}>
                  <SidebarMenuSkeleton showIcon />
                </SidebarMenuItem>
              ))
            : (apps.data ?? []).map((a) => {
                const active = a.id === appId;
                return (
                  <SidebarMenuItem key={a.id}>
                    <SidebarMenuButton asChild isActive={active} className="h-9">
                      <Link href={routes.app(orgId, a.id)} aria-current={active && pathname === routes.app(orgId, a.id) ? "page" : undefined}>
                        <Initial name={a.name} shape="square" className="size-5 rounded-md text-[10px]" />
                        <span className="truncate">{a.name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
          {apps.data?.length === 0 ? <p className="px-2 py-1 text-xs text-sidebar-muted">No apps yet.</p> : null}
        </SidebarMenu>
      </SidebarGroup>
    </>
  );
}

/** Top bar title: where you are, as organization then app. */
export function CustomerTitle() {
  const { orgId, appId, current } = useNav();
  const app = useQuery({ queryKey: orgKeys.app(orgId ?? "", appId ?? ""), queryFn: () => getApp(orgId!, appId!), enabled: !!orgId && !!appId });
  if (!orgId) return <span className="truncate text-sm font-medium">Organizations</span>;
  return (
    <p className="flex min-w-0 items-center gap-1.5 text-sm">
      <Link href={routes.org(orgId)} className={`truncate ${appId ? "text-muted-foreground hover:text-foreground" : "font-medium"}`}>
        {current?.name ?? "Organization"}
      </Link>
      {appId ? (
        <>
          <span aria-hidden className="text-muted-foreground/60">
            /
          </span>
          <span className="truncate font-medium">{app.data?.name ?? "App"}</span>
        </>
      ) : null}
    </p>
  );
}

/** Tabs for the open app's views. None outside an app; the sidebar covers organization pages. */
export function useCustomerTabs(): Tab[] | null {
  const { orgId, appId } = useParams<{ orgId?: string; appId?: string }>();
  const pathname = usePathname();
  if (!orgId || !appId) return null;
  const base = routes.app(orgId, appId);
  const under = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  return [
    { href: base, label: "Overview", active: pathname === base },
    { href: routes.appDeployments(orgId, appId), label: "Deployments", active: under(routes.appDeployments(orgId, appId)) },
    { href: routes.appUpdates(orgId, appId), label: "Updates", active: under(routes.appUpdates(orgId, appId)) },
    { href: routes.appReleases(orgId, appId), label: "Releases", active: under(routes.appReleases(orgId, appId)) },
    { href: routes.appRuntimes(orgId, appId), label: "Runtimes", active: under(routes.appRuntimes(orgId, appId)) },
  ];
}
