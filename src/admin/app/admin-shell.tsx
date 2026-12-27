"use client";

import { HelpLinks } from "@patchpilot/ui/help-links";
import { LogoMark } from "@patchpilot/ui/brand";
import { ConsoleShell } from "@patchpilot/ui/console-shell";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AccountBar } from "./account-bar";
import { AdminNav } from "./admin-nav";
import { locationTitle } from "./location-title";
import { meQuery } from "./session";
import { StatusPanel } from "./status-panel";

/** The staff console frame. The frame appears once the staff API confirms the session; until then the page owns the screen. */
export function AdminShell({ children }: { children: ReactNode }) {
  const me = useQuery(meQuery);
  const title = locationTitle(usePathname());
  return (
    <ConsoleShell
      tone="staff"
      chrome={me.isSuccess}
      sidebarHeader={
        <Link href="/" className="flex items-center gap-2 rounded-md px-2 py-1.5 font-semibold tracking-tight group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <LogoMark />
          <span className="grid leading-tight group-data-[collapsible=icon]:sr-only">
            PatchPilot
            <span className="text-xs font-normal text-sidebar-muted">Staff console</span>
          </span>
        </Link>
      }
      sidebar={me.isSuccess ? <AdminNav roles={me.data.roles} /> : null}
      sidebarFooter={
        <>
          <HelpLinks />
          <StatusPanel compact />
        </>
      }
      title={<span className="truncate text-sm font-medium">{title}</span>}
      end={me.isSuccess ? <AccountBar me={me.data} /> : null}
    >
      {children}
    </ConsoleShell>
  );
}
