import { routes } from "../../../../../../routes";
import { SessionGate } from "../../../../../../session-gate";
import { DashboardsPage } from "./dashboards-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appDashboards(orgId, appId)}>
      <DashboardsPage orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
