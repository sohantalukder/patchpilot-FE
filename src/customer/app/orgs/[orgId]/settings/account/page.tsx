import { SessionGate } from "../../../../session-gate";
import { AccountPage } from "../account-page";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/settings/account`}>
      <AccountPage orgId={orgId} />
    </SessionGate>
  );
}
