import { SessionGate } from "../../../../../../session-gate";
import { UpdateDetail } from "./update-detail";

export default async function UpdatePage({ params }: { params: Promise<{ orgId: string; appId: string; updateId: string }> }) {
  const { orgId, appId, updateId } = await params;
  const path = `/orgs/${encodeURIComponent(orgId)}/apps/${encodeURIComponent(appId)}/updates/${encodeURIComponent(updateId)}`;
  return (
    <SessionGate returnTo={path}>
      <UpdateDetail orgId={orgId} appId={appId} updateId={updateId} />
    </SessionGate>
  );
}
