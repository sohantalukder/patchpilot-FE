import { routes } from "../../../../../../../routes";
import { SessionGate } from "../../../../../../../session-gate";
import { InstallationRecords } from "./installation-records";

export default async function Page({ params }: { params: Promise<{ orgId: string; appId: string; installation: string }> }) {
  const { orgId, appId, installation } = await params;
  return (
    <SessionGate returnTo={routes.appInstallation(orgId, appId, installation)}>
      <InstallationRecords orgId={orgId} appId={appId} installation={installation} />
    </SessionGate>
  );
}
