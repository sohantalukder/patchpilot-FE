import { routes } from "../../../../../../routes";
import { SessionGate } from "../../../../../../session-gate";
import { LogsPage } from "./logs-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appLogs(orgId, appId)}>
      <LogsPage orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
