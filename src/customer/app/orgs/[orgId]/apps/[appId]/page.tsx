import { SessionGate } from "../../../../session-gate";
import { AppDetail } from "./app-detail";

export default async function AppPage({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/apps/${encodeURIComponent(appId)}`}>
      <AppDetail orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
