import { routes } from "../../../../../../../../routes";
import { SessionGate } from "../../../../../../../../session-gate";
import { EditMonitorPage } from "./edit-monitor-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string; monitorId: string }> }) {
  const { orgId, appId, monitorId } = await params;
  return (
    <SessionGate returnTo={routes.appMonitorEdit(orgId, appId, monitorId)}>
      <EditMonitorPage orgId={orgId} appId={appId} monitorId={monitorId} />
    </SessionGate>
  );
}
