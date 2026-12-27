"use client";

import type { Me } from "@patchpilot/api/customer";
import { isUnauthenticated } from "@patchpilot/api/errors";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@patchpilot/ui/components/dropdown-menu";
import { Initial } from "@patchpilot/ui/initial";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Check, ChevronsUpDown, LogOut } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { api } from "./api";
import { listOrganizations, organizationsKey } from "./organization-list-query";
import { roleLabel } from "./role-label";
import { routes } from "./routes";
import { endSession } from "./session";

/**
 * Foot of the sidebar: the organization you're in and who you are, in one menu to switch organization or sign out.
 * A failed sign-out keeps the console, because the session is still valid.
 */
export function OrgAccountMenu({ me }: { me: Me }) {
  const client = useQueryClient();
  const { orgId } = useParams<{ orgId?: string }>();
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const current = orgs.data?.find((o) => o.id === orgId);
  const logout = useMutation({
    mutationFn: () => api.session.logout({}),
    onSuccess: () => endSession(client),
    onError: (error) => {
      if (isUnauthenticated(error)) endSession(client);
    },
  });
  const person = me.displayName || me.email || "Your account";
  return (
    <>
      {logout.isError && !isUnauthenticated(logout.error) ? (
        <p role="alert" className="px-2 text-xs text-destructive">
          Sign-out failed. Try again.
        </p>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Organization and account"
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-md p-2 text-left hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:[&>span:not(:first-child)]:sr-only group-data-[collapsible=icon]:[&>svg]:hidden"
        >
          <Initial name={current?.name ?? person} shape="square" className="size-8 rounded-md text-xs" />
          <span className="grid min-w-0 flex-1 leading-tight">
            <span className="truncate text-[13px] font-medium">{current ? current.name : "No organization"}</span>
            <span className="truncate text-xs text-sidebar-muted">
              {current ? `${roleLabel(current.myRole)} · ` : ""}
              {person}
            </span>
          </span>
          <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-sidebar-muted" />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-64">
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Organizations</DropdownMenuLabel>
          {(orgs.data ?? []).map((o) => (
            <DropdownMenuItem key={o.id} asChild>
              <Link href={routes.org(o.id)}>
                <Initial name={o.name} shape="square" className="size-5 rounded-[5px] text-[10px]" />
                <span className="truncate">{o.name}</span>
                {o.id === orgId ? <Check className="ml-auto size-4" aria-label="Current" /> : null}
              </Link>
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem asChild>
            <Link href={routes.home}>
              <Building2 aria-hidden className="size-4" />
              All organizations
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="grid font-normal leading-tight">
            <span className="sr-only">Signed in as </span>
            <span className="truncate text-sm font-medium">{person}</span>
            {me.displayName && me.email ? <span className="truncate text-xs text-muted-foreground">{me.email}</span> : null}
          </DropdownMenuLabel>
          <DropdownMenuItem disabled={logout.isPending} onSelect={() => logout.mutate()}>
            <LogOut aria-hidden className="size-4" />
            {logout.isPending ? "Signing out…" : "Sign out"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
