import { routes } from "../../../../../routes";
import { SessionGate } from "../../../../../session-gate";
import { StabilityPage } from "./stability-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appStability(orgId, appId)}>
      <StabilityPage orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
