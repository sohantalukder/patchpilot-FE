import { SessionGate } from "../../../session-gate";
import { TokensPage } from "./tokens-page";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/tokens`}>
      <TokensPage orgId={orgId} />
    </SessionGate>
  );
}
