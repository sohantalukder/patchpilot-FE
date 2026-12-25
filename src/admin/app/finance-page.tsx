"use client";

import { EmptyState, PageHeader } from "@patchpilot/ui/page";

import { BillingEvents } from "./billing-events";
import { canChangeFinance, canReadFinance } from "./finance-rules";
import { FinanceSummary } from "./finance-summary";
import { PlanVersions } from "./plan-versions";
import { useMe } from "./session";

/** Staff finance (ADR-0019 §7): subscription states, plan versions with two-person approval, and webhook events. */
export function FinancePage() {
  const me = useMe();
  const roles = me?.roles ?? [];
  return (
    <div className="space-y-10">
      <PageHeader
        title="Finance"
        description="Subscriptions as Paddle reported them, plan versions and webhook events. Organizations appear by ID only; refunds happen in Paddle and show up here."
      />
      {canReadFinance(roles) ? (
        <>
          <FinanceSummary />
          <PlanVersions canChange={canChangeFinance(roles)} myId={me?.identityId ?? ""} />
          <BillingEvents canRetry={canChangeFinance(roles)} />
        </>
      ) : (
        <EmptyState title="Billing staff and staff admins only.">Ask a staff admin for the billing role if your work needs it.</EmptyState>
      )}
    </div>
  );
}
