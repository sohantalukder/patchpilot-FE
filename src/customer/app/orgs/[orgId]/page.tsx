import { ConsoleShell } from "@patchpilot/ui/console-shell";

import { SessionGate } from "../../session-gate";
import { OrganizationDetail } from "./organization-detail";

export default async function OrganizationPage({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <ConsoleShell surface="Customer console" tone="customer">
      <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}`}>
        <OrganizationDetail orgId={orgId} />
      </SessionGate>
    </ConsoleShell>
  );
}
