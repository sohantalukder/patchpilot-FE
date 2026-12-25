"use client";

import { Initial } from "@patchpilot/ui/initial";
import type { Organization } from "@patchpilot/api/customer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@patchpilot/ui/components/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@patchpilot/ui/components/sidebar";
import { Check, ChevronsUpDown, Building2 } from "lucide-react";
import Link from "next/link";

import { roleLabel } from "./role-label";
import { routes } from "./routes";

/** The organization in view, with a menu to switch to another or see them all. */
export function OrgSwitcher({ orgs, current }: { orgs: Organization[]; current?: Organization }) {
  const name = current?.name ?? "Organization";
  return (
    <SidebarMenu className="mb-2">
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" className="border border-sidebar-border bg-background shadow-xs data-[state=open]:bg-sidebar-accent">
              <Initial name={name} className="size-8 text-sm" />
              <span className="grid min-w-0 flex-1 text-left leading-tight">
                <span className="truncate font-semibold">{name}</span>
                <span className="truncate text-xs text-sidebar-muted">{current ? roleLabel(current.myRole) : " "}</span>
              </span>
              <ChevronsUpDown aria-hidden className="ml-auto size-4 text-sidebar-muted" />
              <span className="sr-only">Switch organization</span>
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-60">
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Organizations</DropdownMenuLabel>
            {orgs.map((o) => (
              <DropdownMenuItem key={o.id} asChild>
                <Link href={routes.org(o.id)}>
                  <Initial name={o.name} className="size-6 text-[11px]" />
                  <span className="truncate">{o.name}</span>
                  {o.id === current?.id ? <Check className="ml-auto size-4" aria-label="Current" /> : null}
                </Link>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={routes.home}>
                <Building2 className="size-4" />
                All organizations
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
