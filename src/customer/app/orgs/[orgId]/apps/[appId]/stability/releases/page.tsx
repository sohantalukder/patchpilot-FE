import { routes } from "../../../../../../routes";
import { SessionGate } from "../../../../../../session-gate";
import { ReleasesPage } from "./releases-page";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appReleaseHealth(orgId, appId)}>
      <ReleasesPage orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
