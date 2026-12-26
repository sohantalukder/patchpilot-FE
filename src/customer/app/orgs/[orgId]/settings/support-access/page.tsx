import { SessionGate } from "../../../../session-gate";
import { SupportAccessPage } from "../support-access-page";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/settings/support-access`}>
      <SupportAccessPage orgId={orgId} />
    </SessionGate>
  );
}
