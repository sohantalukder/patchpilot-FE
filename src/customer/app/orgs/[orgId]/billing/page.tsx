import { SessionGate } from "../../../session-gate";
import { BillingPage } from "./billing-page";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/billing`}>
      <BillingPage orgId={orgId} />
    </SessionGate>
  );
}
