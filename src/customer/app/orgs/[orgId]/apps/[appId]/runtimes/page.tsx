import { PageHeader } from "@patchpilot/ui/page";

import { routes } from "../../../../../routes";
import { SessionGate } from "../../../../../session-gate";
import { ReactNativeOnly } from "../react-native-only";
import { RuntimeList } from "../runtime-list";

export default async function RuntimesPage({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appRuntimes(orgId, appId)}>
      <ReactNativeOnly orgId={orgId} appId={appId} title="Runtimes">
        <div className="space-y-6">
          <PageHeader
            title="Runtimes"
            description="Each runtime is one set of native code. A native change gives a new runtime, so updates are never sent to a build they weren't made for."
          />
          <RuntimeList orgId={orgId} appId={appId} />
        </div>
      </ReactNativeOnly>
    </SessionGate>
  );
}
