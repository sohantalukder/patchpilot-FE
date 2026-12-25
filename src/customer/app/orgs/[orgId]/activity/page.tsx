import { SessionGate } from "../../../session-gate";
import { ActivityPage } from "./activity-page";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/activity`}>
      <ActivityPage orgId={orgId} />
    </SessionGate>
  );
}
