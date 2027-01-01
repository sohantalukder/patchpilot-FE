import { routes } from "../../../../../../../routes";
import { SessionGate } from "../../../../../../../session-gate";
import { MonitorPage } from "./monitor-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string; monitorId: string }> }) {
  const { orgId, appId, monitorId } = await params;
  return (
    <SessionGate returnTo={routes.appMonitor(orgId, appId, monitorId)}>
      <MonitorPage orgId={orgId} appId={appId} monitorId={monitorId} />
    </SessionGate>
  );
}
