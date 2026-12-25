import { PageHeader } from "@patchpilot/ui/page";

import { routes } from "../../../../../routes";
import { SessionGate } from "../../../../../session-gate";
import { SigningRoots } from "../signing-roots";

export default async function KeysPage({ params }: { params: Promise<{ orgId: string; appId: string }> }) {
  const { orgId, appId } = await params;
  return (
    <SessionGate returnTo={routes.appKeys(orgId, appId)}>
      <div className="space-y-6">
        <PageHeader
          title="Signing keys"
          description="The public keys this app trusts, from its signing root. PatchPilot never holds your private keys, so keys are created and rotated in the CLI."
        />
        <SigningRoots orgId={orgId} appId={appId} />
      </div>
    </SessionGate>
  );
}
