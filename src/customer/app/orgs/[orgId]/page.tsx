import { SessionGate } from "../../session-gate";
import { OrganizationDetail } from "./organization-detail";

export default async function OrganizationPage({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <>
      <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}`}>
        <OrganizationDetail orgId={orgId} />
      </SessionGate>
    </>
  );
}
