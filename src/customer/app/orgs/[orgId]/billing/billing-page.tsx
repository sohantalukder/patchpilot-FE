"use client";

import { canManageBilling } from "../../../permissions";
import { SettingsScreen } from "../settings/settings-screen";
import { BillingOverview } from "./billing-overview";

/** Settings > Billing: the organization's plan, usage and invoices (ADR-0019), for owners, admins and billing members. */
export function BillingPage({ orgId }: { orgId: string }) {
  return (
    <SettingsScreen
      orgId={orgId}
      title="Billing"
      description={() => "The plan this organization is on, what it has used this month, and its invoices. PatchPilot never sees card details."}
      audience="billing"
    >
      {(org) => <BillingOverview orgId={orgId} canManage={canManageBilling(org.myRole)} />}
    </SettingsScreen>
  );
}
