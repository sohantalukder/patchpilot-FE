import { SessionGate } from "../../../../session-gate";
import { SecurityPage } from "../security-page";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/settings/security`}>
      <SecurityPage orgId={orgId} />
    </SessionGate>
  );
}
