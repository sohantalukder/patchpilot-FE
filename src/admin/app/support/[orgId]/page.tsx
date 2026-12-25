import { SessionGate } from "../../session-gate";
import { SupportView } from "../../support-view";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/support/${encodeURIComponent(orgId)}`}>
      <SupportView orgId={orgId} />
    </SessionGate>
  );
}
