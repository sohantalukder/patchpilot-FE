"use client";

import { EmptyState, PageHeader } from "@patchpilot/ui/page";

import { canManage } from "../../../permissions";
import { ApiTokens } from "../api-tokens";
import { OrgPage } from "../org-page";

/** API tokens for the CLI and CI, for owners and admins. */
export function TokensPage({ orgId }: { orgId: string }) {
  return (
    <OrgPage orgId={orgId}>
      {(org) => (
        <div className="space-y-8">
          <PageHeader title="API tokens" description="Tokens let the PatchPilot CLI and your CI act for this organization. Signing keys never leave your machine." />
          {canManage(org.myRole) ? <ApiTokens orgId={orgId} /> : <EmptyState title="Only owners and admins manage API tokens." />}
        </div>
      )}
    </OrgPage>
  );
}
