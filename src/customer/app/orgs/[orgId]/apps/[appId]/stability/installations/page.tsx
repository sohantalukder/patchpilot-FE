import { routes } from "../../../../../../routes";
import { SessionGate } from "../../../../../../session-gate";
import { InstallationSearch } from "./installation-search";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appInstallations(orgId, appId)}>
      <InstallationSearch orgId={orgId} appId={appId} />
    </SessionGate>
  );
}
