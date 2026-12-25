"use client";

import { EmptyState, PageHeader } from "@patchpilot/ui/page";

import { canManageBilling, canReadBilling } from "../../../permissions";
import { OrgPage } from "../org-page";
import { BillingOverview } from "./billing-overview";

/** The organization's plan, usage and invoices (ADR-0019), for owners, admins and billing members. */
export function BillingPage({ orgId }: { orgId: string }) {
  return (
    <OrgPage orgId={orgId}>
      {(org) => (
        <div className="space-y-8">
          <PageHeader
            title="Billing"
            description="The plan this organization is on, what it has used this month, and its invoices. PatchPilot never sees card details."
          />
          {canReadBilling(org.myRole) ? (
            <BillingOverview orgId={orgId} canManage={canManageBilling(org.myRole)} />
          ) : (
            <EmptyState title="Only owners, admins and billing members see billing." />
          )}
        </div>
      )}
    </OrgPage>
  );
}
