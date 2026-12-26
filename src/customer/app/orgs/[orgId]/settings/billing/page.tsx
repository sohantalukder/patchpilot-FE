import { SessionGate } from "../../../../session-gate";
import { BillingPage } from "../../billing/billing-page";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/settings/billing`}>
      <BillingPage orgId={orgId} />
    </SessionGate>
  );
}
