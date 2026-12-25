"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";

import { listOrganizations, organizationsKey } from "./organization-list-query";
import { listApps, orgKeys } from "./orgs/[orgId]/queries";
import { routes } from "./routes";

/** Top bar: where you are, as organization then app, each linking back up. */
export function LocationTitle() {
  const { orgId, appId } = useParams<{ orgId?: string; appId?: string }>();
  const orgs = useQuery({ queryKey: organizationsKey, queryFn: listOrganizations });
  const apps = useQuery({ queryKey: orgKeys.apps(orgId ?? ""), queryFn: () => listApps(orgId!), enabled: !!orgId && !!appId });
  if (!orgId) return <span className="truncate text-sm font-medium">Organizations</span>;
  const org = orgs.data?.find((o) => o.id === orgId);
  const app = apps.data?.find((a) => a.id === appId);
  return (
    <nav aria-label="Location" className="flex min-w-0 items-center gap-1.5 text-sm">
      <Link href={routes.org(orgId)} className={`truncate ${appId ? "text-muted-foreground hover:text-foreground" : "font-medium"}`}>
        {org?.name ?? "Organization"}
      </Link>
      {appId ? (
        <>
          <span aria-hidden className="text-muted-foreground/60">
            /
          </span>
          <Link href={routes.app(orgId, appId)} className="truncate font-medium">
            {app?.name ?? "App"}
          </Link>
        </>
      ) : null}
    </nav>
  );
}
