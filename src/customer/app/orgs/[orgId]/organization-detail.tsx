"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { LoadError } from "@patchpilot/ui/load-error";

import { canManage } from "../../permissions";
import { roleLabel } from "../../role-label";
import { useEndSessionOnUnauthenticated } from "../../session";
import { ApiTokens } from "./api-tokens";
import { AppsSection } from "./apps-section";
import { Invitations } from "./invitations";
import { MemberList } from "./member-list";
import { getOrganization, orgKeys } from "./queries";
import { RenameOrganizationForm } from "./rename-organization-form";

/** One organization: apps and members for everyone in it; settings, invitations and API tokens for owners and admins. */
export function OrganizationDetail({ orgId }: { orgId: string }) {
  const org = useQuery({ queryKey: orgKeys.organization(orgId), queryFn: () => getOrganization(orgId) });
  useEndSessionOnUnauthenticated(org.error);

  const back = (
    <Link href="/" className="text-sm font-medium text-muted-foreground underline-offset-4 hover:underline">
      ← All organizations
    </Link>
  );

  if (org.isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        Loading organization…
      </p>
    );
  }
  if (org.isError) {
    const code = rpcCode(org.error);
    if (code === "not_found" || code === "permission_denied") {
      return (
        <div className="space-y-4">
          {back}
          <div className="rounded-lg border border-border bg-card p-6">
            <h1 className="font-heading text-xl font-semibold">Organization not found</h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">It may not exist, or you&apos;re not a member of it.</p>
          </div>
        </div>
      );
    }
    return <LoadError what="this organization" onRetry={() => void org.refetch()} retrying={org.isFetching} />;
  }

  const manage = canManage(org.data.myRole);
  return (
    <div className="space-y-8">
      <div>
        {back}
        <h1 className="mt-3 break-words font-heading text-2xl font-semibold tracking-tight sm:text-3xl">{org.data.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your role: {roleLabel(org.data.myRole)}</p>
      </div>
      <AppsSection orgId={orgId} canRegister={manage} />
      {manage ? <RenameOrganizationForm org={org.data} /> : null}
      <MemberList orgId={orgId} myRole={org.data.myRole} />
      {manage ? <Invitations orgId={orgId} myRole={org.data.myRole} /> : null}
      {manage ? <ApiTokens orgId={orgId} /> : null}
    </div>
  );
}
