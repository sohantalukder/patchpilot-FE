import { SessionGate } from "../../../session-gate";
import { MembersPage } from "./members-page";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/members`}>
      <MembersPage orgId={orgId} />
    </SessionGate>
  );
}
