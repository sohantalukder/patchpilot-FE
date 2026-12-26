import { PageHeader } from "@patchpilot/ui/page";

import { routes } from "../../../../../routes";
import { SessionGate } from "../../../../../session-gate";
import { ReactNativeOnly } from "../react-native-only";
import { ReleaseHistory } from "../release-history";

export default async function ReleasesPage({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appReleases(orgId, appId)}>
      <ReactNativeOnly orgId={orgId} appId={appId} title="Releases">
        <div className="space-y-6">
          <PageHeader title="Releases" description="Store builds registered with the CLI, newest first." />
          <ReleaseHistory orgId={orgId} appId={appId} />
        </div>
      </ReactNativeOnly>
    </SessionGate>
  );
}
