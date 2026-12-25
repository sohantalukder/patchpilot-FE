"use client";

import { DeploymentState } from "@patchpilot/api/customer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@patchpilot/ui/components/dropdown-menu";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Inbox } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { canApprove } from "./navigation";
import { listOrganizations, organizationsKey } from "./organization-list-query";
import { platformLabel } from "./orgs/[orgId]/app-rules";
import { listApps, listDeployments, orgKeys } from "./orgs/[orgId]/queries";
import { routes } from "./routes";

/** Deployments in this organization waiting for an approval, for the people who approve. Hidden for everyone else. */
export function ApprovalsInbox() {
  const { orgId } = useParams<{ orgId?: string }>();
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const role = orgs.data?.find((o) => o.id === orgId)?.myRole;
  const show = !!orgId && canApprove(role);
  const apps = useQuery({ queryKey: orgKeys.apps(orgId ?? ""), queryFn: () => listApps(orgId!), enabled: show });
  const lists = useQueries({
    queries: (show ? (apps.data ?? []) : []).map((a) => ({
      queryKey: orgKeys.deployments(orgId!, a.id),
      queryFn: () => listDeployments(orgId!, a.id),
    })),
  });
  if (!show) return null;
  const waiting = (apps.data ?? []).flatMap((a, i) =>
    (lists[i]?.data ?? []).filter((d) => d.state === DeploymentState.AWAITING_APPROVAL).map((d) => ({ app: a, d })),
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={waiting.length ? `Approvals, ${waiting.length} waiting` : "Approvals, none waiting"}
        className="relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-md border bg-background text-muted-foreground hover:text-foreground data-[state=open]:bg-accent"
      >
        <Inbox aria-hidden className="size-4" />
        {waiting.length ? (
          <span aria-hidden className="absolute -top-1 -right-1 grid min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] leading-4 font-semibold text-brand-foreground">
            {waiting.length}
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Waiting for approval</DropdownMenuLabel>
        {waiting.length === 0 ? (
          <p className="px-2 pb-2 text-sm text-muted-foreground">Nothing needs your approval.</p>
        ) : (
          waiting.map(({ app, d }) => (
            <DropdownMenuItem key={d.id} asChild>
              <Link href={routes.deployment(orgId!, app.id, d.id)} className="flex flex-col items-start gap-0.5">
                <span className="text-sm font-medium">{app.name}</span>
                <span className="text-xs text-muted-foreground">
                  {d.channel} · {platformLabel(d.platform)}
                  {d.requestedByMe ? " · requested by you (someone else approves)" : ""}
                </span>
              </Link>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
