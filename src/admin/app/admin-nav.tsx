"use client";

import { StaffRole } from "@patchpilot/api/admin";
import { SidebarGroup, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@patchpilot/ui/components/sidebar";
import { LayoutDashboard, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Staff sidebar: the overview, and staff roles for staff admins. Only pages that exist are listed. */
export function AdminNav({ roles }: { roles: StaffRole[] }) {
  const path = usePathname();
  const home = path === "/";
  const staff = path === "/staff";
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
