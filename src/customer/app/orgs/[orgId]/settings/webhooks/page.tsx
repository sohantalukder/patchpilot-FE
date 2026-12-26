import { SessionGate } from "../../../../session-gate";
import { WebhooksPage } from "../webhooks-page";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/settings/webhooks`}>
      <WebhooksPage orgId={orgId} />
    </SessionGate>
  );
}
