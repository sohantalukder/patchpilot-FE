import { SessionGate } from "../../../session-gate";
import { SupportPage } from "./support-page";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/support`}>
      <SupportPage orgId={orgId} />
    </SessionGate>
  );
}
