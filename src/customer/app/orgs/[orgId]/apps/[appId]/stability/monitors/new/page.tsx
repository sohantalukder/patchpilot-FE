import { routes } from "../../../../../../../routes";
import { SessionGate } from "../../../../../../../session-gate";
import { NewMonitorPage } from "./new-monitor-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appMonitorNew(orgId, appId)}>
      <NewMonitorPage orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
