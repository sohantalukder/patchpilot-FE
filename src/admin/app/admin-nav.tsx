"use client";

import { StaffRole } from "@patchpilot/api/admin";
import { SidebarGroup, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@patchpilot/ui/components/sidebar";
import { LayoutDashboard, ReceiptText, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { canReadFinance } from "./finance-rules";

/** Staff sidebar: the overview, finance for billing staff and staff admins, staff roles for staff admins. */
export function AdminNav({ roles }: { roles: StaffRole[] }) {
  const path = usePathname();
  const home = path === "/";
  const staff = path === "/staff";
  const finance = path === "/finance";
  return (
    <SidebarGroup>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton asChild isActive={home} className="h-9">
            <Link href="/" aria-current={home ? "page" : undefined}>
              <LayoutDashboard />
              <span>Overview</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
        {canReadFinance(roles) ? (
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={finance} className="h-9">
              <Link href="/finance" aria-current={finance ? "page" : undefined}>
                <ReceiptText />
                <span>Finance</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : null}
        {roles.includes(StaffRole.STAFF_ADMIN) ? (
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={staff} className="h-9">
              <Link href="/staff" aria-current={staff ? "page" : undefined}>
                <ShieldCheck />
                <span>Staff roles</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : null}
      </SidebarMenu>
    </SidebarGroup>
  );
}
