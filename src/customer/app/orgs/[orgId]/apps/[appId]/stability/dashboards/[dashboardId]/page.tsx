import { routes } from "../../../../../../../routes";
import { SessionGate } from "../../../../../../../session-gate";
import { DashboardPage } from "./dashboard-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string; dashboardId: string }> }) {
  const { orgId, appId, dashboardId } = await params;
  return (
    <SessionGate returnTo={routes.appDashboard(orgId, appId, dashboardId)}>
      <DashboardPage orgId={orgId} appId={appId} dashboardId={dashboardId} />
    </SessionGate>
  );
}
