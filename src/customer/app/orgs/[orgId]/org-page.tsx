"use client";

import type { Organization } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";

import { useEndSessionOnUnauthenticated } from "../../session";
import { getOrganization, orgKeys } from "./queries";

type Props = {
  orgId: string;
  children: (org: Organization) => ReactNode;
};

/** Loads the organization for one of its pages and covers loading, not-found and failure. */
export function OrgPage({ orgId, children }: Props) {
  const org = useQuery({ queryKey: orgKeys.organization(orgId), queryFn: () => getOrganization(orgId) });
  useEndSessionOnUnauthenticated(org.error);

  if (org.isPending) {
    return (
      <Loading label="Loading organization…" shape="text" />
    );
  }
  if (org.isError) {
    const code = rpcCode(org.error);
    if (code === "not_found" || code === "permission_denied") {
      return (
        <div className="max-w-xl space-y-4">
          <h1 className="text-xl font-bold">Organization not found</h1>
          <EmptyState title="It may not exist, or you're not a member of it.">
            <Link href="/" className="font-medium text-foreground underline">
              Back to your organizations
            </Link>
          </EmptyState>
        </div>
      );
    }
    return <LoadError what="this organization" onRetry={() => void org.refetch()} retrying={org.isFetching} />;
  }
  return <>{children(org.data)}</>;
}
