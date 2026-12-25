"use client";

import { ConsoleShell } from "@patchpilot/ui/console-shell";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { HelpMenu } from "./help-menu";
import { LocationTitle } from "./location-title";
import { OrgAccountMenu } from "./org-account-menu";
import { meQuery } from "./session";
import { SidebarNav, SidebarTop } from "./sidebar-nav";

/**
 * The customer console frame: search and approvals on top of the sidebar, Home and an apps tree with each app's
 * pages nested under it, the workspace pages, then help and the organization-and-account menu at the foot.
 */
export function CustomerShell({ children }: { children: ReactNode }) {
  const me = useQuery(meQuery);
  return (
    <ConsoleShell
      tone="customer"
      chrome={me.isSuccess}
      sidebarHeader={<SidebarTop />}
      sidebar={<SidebarNav />}
      sidebarFooter={
        me.isSuccess ? (
          <div className="space-y-1">
            <HelpMenu />
            <OrgAccountMenu me={me.data} />
          </div>
        ) : null
      }
      title={<LocationTitle />}
    >
      {children}
    </ConsoleShell>
  );
}
