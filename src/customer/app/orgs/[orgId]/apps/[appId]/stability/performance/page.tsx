import { routes } from "../../../../../../routes";
import { SessionGate } from "../../../../../../session-gate";
import { PerformancePage } from "./performance-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appPerformance(orgId, appId)}>
      <PerformancePage orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
