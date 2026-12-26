"use client";

import type { App } from "@patchpilot/api/customer";
import { LogoMark } from "@patchpilot/ui/brand";
import {
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@patchpilot/ui/components/sidebar";
import { Initial } from "@patchpilot/ui/initial";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Building2, ChevronRight, CreditCard, History, House, KeyRound, LifeBuoy, Plus, Settings, Users } from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useState, type ComponentType } from "react";

import { ApprovalsInbox } from "./approvals-inbox";
import { CommandPalette } from "./command-palette";
import { hasCodeUpdates } from "./framework";
import { contextTabs, settingsPages, type Tab } from "./navigation";
import { listOrganizations, organizationsKey } from "./organization-list-query";
import { liveChannels } from "./orgs/[orgId]/overview-rules";
import { listApps, listDeployments, orgKeys } from "./orgs/[orgId]/queries";
import { useUnreadReplies } from "./orgs/[orgId]/support/unread";
import { routes } from "./routes";

const icons: Record<string, ComponentType<{ className?: string }>> = { Members: Users, Billing: CreditCard, "API tokens": KeyRound, Activity: History, Settings, Support: LifeBuoy };

/** Top of the sidebar: search and, for approvers, the approvals inbox. Outside an organization, the brand. */
export function SidebarTop() {
  const { orgId } = useParams<{ orgId?: string }>();
  if (!orgId) {
    return (
      <Link href={routes.home} className="flex items-center gap-2 rounded-md px-2 py-1.5 font-semibold tracking-tight">
        <LogoMark />
        PatchPilot
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-1.5 px-1">
      <CommandPalette wide />
      <ApprovalsInbox />
    </div>
  );
}

/**
 * The sidebar body: Home, then every app as a tree with its pages nested under it (the open app expanded), then the
 * organization's workspace pages for the roles that can use them.
 */
export function SidebarNav() {
  const { orgId, appId } = useParams<{ orgId?: string; appId?: string }>();
  const pathname = usePathname();
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const apps = useQuery({ queryKey: orgKeys.apps(orgId ?? ""), queryFn: () => listApps(orgId!), enabled: !!orgId });
  const unread = useUnreadReplies(orgId);
  const lists = useQueries({
    queries: (apps.data ?? []).map((a) => ({ queryKey: orgKeys.deployments(orgId!, a.id), queryFn: () => listDeployments(orgId!, a.id) })),
  });
  if (!orgId) {
    return (
      <SidebarGroup>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive className="h-8">
              <Link href={routes.home} aria-current="page">
                <Building2 />
                <span>Organizations</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    );
  }
  const current = orgs.data?.find((o) => o.id === orgId);
  const [, ...workspace] = contextTabs(orgId, undefined, pathname, current?.myRole);
  const home = pathname === routes.org(orgId);
  return (
    <>
      <SidebarGroup>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={home} className="h-8 data-[active=true]:[&>svg]:text-brand">
              <Link href={routes.org(orgId)} aria-current={home ? "page" : undefined}>
                <House />
                <span>Home</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
      <SidebarGroup>
        <SidebarGroupLabel className="text-[11px] font-medium tracking-wide text-sidebar-muted uppercase">Apps</SidebarGroupLabel>
        <SidebarGroupAction asChild title="Register an app">
          <Link href={`${routes.org(orgId)}?register=1`} aria-label="Register an app">
            <Plus />
          </Link>
        </SidebarGroupAction>
        <SidebarMenu>
          {apps.isPending ? (
            <SidebarMenuItem>
              <SidebarMenuSkeleton showIcon />
            </SidebarMenuItem>
          ) : (apps.data ?? []).length === 0 ? (
            <p className="px-2 py-1 text-xs text-sidebar-muted">No apps yet.</p>
          ) : (
            (apps.data ?? []).map((a, i) => (
              <AppBranch key={a.id} orgId={orgId} app={a} open={a.id === appId} pathname={pathname} live={liveChannels(lists[i]?.data ?? []).some((l) => !l.paused)} />
            ))
          )}
        </SidebarMenu>
      </SidebarGroup>
      {workspace.length ? (
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] font-medium tracking-wide text-sidebar-muted uppercase">Workspace</SidebarGroupLabel>
          <SidebarMenu>
            {workspace.map((t) => {
              const Icon = icons[t.label] ?? Settings;
              if (t.label === "Settings") {
                return <SettingsBranch key={t.href} tab={t} pages={settingsPages(orgId, pathname, current?.myRole)} />;
              }
              return (
                <SidebarMenuItem key={t.href}>
                  <SidebarMenuButton asChild isActive={t.active} className="h-8 data-[active=true]:[&>svg]:text-brand">
                    <Link href={t.href} aria-current={t.active ? "page" : undefined}>
                      <Icon />
                      <span>{t.label}</span>
                    </Link>
                  </SidebarMenuButton>
                  {t.label === "Support" && unread ? (
                    <SidebarMenuBadge className="bg-brand text-brand-foreground">
                      {unread}
                      <span className="sr-only"> unread {unread === 1 ? "reply" : "replies"}</span>
                    </SidebarMenuBadge>
                  ) : null}
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      ) : null}
    </>
  );
}

/** Settings as a branch like an app: its screens nested under it, unfolded while you're in one. */
function SettingsBranch({ tab, pages }: { tab: Tab; pages: Tab[] }) {
  const [expanded, setExpanded] = useState(tab.active);
  const [wasActive, setWasActive] = useState(tab.active);
  if (tab.active !== wasActive) {
    setWasActive(tab.active);
    if (tab.active) setExpanded(true);
  }
  return (
    <SidebarMenuItem>
      <SidebarMenuButton onClick={() => setExpanded((e) => !e)} aria-expanded={expanded} isActive={tab.active && !expanded} className="h-8 data-[active=true]:[&>svg]:text-brand">
        <Settings />
        <span>Settings</span>
        <ChevronRight aria-hidden className={`ml-auto !size-3.5 text-sidebar-muted transition-transform ${expanded ? "rotate-90" : ""}`} />
      </SidebarMenuButton>
      {expanded ? (
        <SidebarMenuSub>
          {pages.map((p) => (
            <SidebarMenuSubItem key={p.href}>
              <SidebarMenuSubButton asChild isActive={p.active}>
                <Link href={p.href} aria-current={p.active ? "page" : undefined}>
                  {p.label}
                </Link>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      ) : null}
    </SidebarMenuItem>
  );
}

function AppBranch({ orgId, app, open, pathname, live }: { orgId: string; app: App; open: boolean; pathname: string; live: boolean }) {
  const [expanded, setExpanded] = useState(open);
  const [wasOpen, setWasOpen] = useState(open);
  // Opening an app (by link or search) unfolds its branch; folding it afterwards is the person's choice.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setExpanded(true);
  }
  const shown = expanded;
  const pages = contextTabs(orgId, app.id, pathname, undefined, hasCodeUpdates(app));
  return (
    <SidebarMenuItem>
      <SidebarMenuButton onClick={() => setExpanded((e) => !e)} aria-expanded={shown} className="h-8">
        <ChevronRight aria-hidden className={`!size-3.5 text-sidebar-muted transition-transform ${shown ? "rotate-90" : ""}`} />
        <Initial name={app.name} shape="square" className="size-5 rounded-[5px] text-[10px]" />
        <span className="truncate">{app.name}</span>
        {live ? <span role="img" aria-label="Live update" className="ml-auto size-1.5 shrink-0 rounded-full bg-brand" /> : null}
      </SidebarMenuButton>
      {shown ? (
        <SidebarMenuSub>
          {pages.map((t) => (
            <SidebarMenuSubItem key={t.href}>
              <SidebarMenuSubButton asChild isActive={t.active}>
                <Link href={t.href} aria-current={t.active ? "page" : undefined}>
                  {t.label}
                </Link>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      ) : null}
    </SidebarMenuItem>
  );
}
