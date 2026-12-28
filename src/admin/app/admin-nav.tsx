"use client";

import { StaffRole } from "@patchpilot/api/admin";
import { SidebarGroup, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@patchpilot/ui/components/sidebar";
import { Bug, FileSearch, Inbox, LayoutDashboard, LifeBuoy, ListRestart, Mail, ReceiptText, ScrollText, ShieldCheck, Siren } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { canReadStaffAudit } from "./audit-page";
import { canReadDebug } from "./debug-rules";
import { canReadFinance } from "./finance-rules";
import { canReadHolds } from "./incident-rules";
import { canReadJobs } from "./jobs-page";
import { canUseSupport } from "./support-rules";

/** Staff sidebar: the overview, incidents, failed jobs, logs and crashes for security and operations, tickets, contact requests and support access for support staff, finance for billing staff and staff admins, the audit log for staff admins and security, staff roles for staff admins. */
export function AdminNav({ roles }: { roles: StaffRole[] }) {
  const path = usePathname();
  const home = path === "/";
  const staff = path === "/staff";
  const finance = path === "/finance";
  const support = path.startsWith("/support");
  const tickets = path.startsWith("/tickets");
  const contact = path.startsWith("/contact");
  const incidents = path === "/incidents";
  const audit = path === "/audit";
  const jobs = path === "/jobs";
  const logs = path.startsWith("/logs");
  const crashes = path === "/crashes";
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
        {canReadHolds(roles) ? (
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={incidents} className="h-9">
              <Link href="/incidents" aria-current={incidents ? "page" : undefined}>
                <Siren />
                <span>Incidents</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : null}
        {canReadJobs(roles) ? (
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={jobs} className="h-9">
              <Link href="/jobs" aria-current={jobs ? "page" : undefined}>
                <ListRestart />
                <span>Jobs</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : null}
        {canReadDebug(roles) ? (
          <>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={logs} className="h-9">
                <Link href="/logs" aria-current={logs ? "page" : undefined}>
                  <FileSearch />
                  <span>Logs</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={crashes} className="h-9">
                <Link href="/crashes" aria-current={crashes ? "page" : undefined}>
                  <Bug />
                  <span>Crashes</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </>
        ) : null}
        {canUseSupport(roles) ? (
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={tickets} className="h-9">
              <Link href="/tickets" aria-current={tickets ? "page" : undefined}>
                <Inbox />
                <span>Tickets</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : null}
        {canUseSupport(roles) ? (
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={contact} className="h-9">
              <Link href="/contact" aria-current={contact ? "page" : undefined}>
                <Mail />
                <span>Contact requests</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : null}
        {canUseSupport(roles) ? (
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={support} className="h-9">
              <Link href="/support" aria-current={support ? "page" : undefined}>
                <LifeBuoy />
                <span>Support access</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : null}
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
        {canReadStaffAudit(roles) ? (
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={audit} className="h-9">
              <Link href="/audit" aria-current={audit ? "page" : undefined}>
                <ScrollText />
                <span>Audit log</span>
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
