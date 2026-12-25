import { SessionGate } from "../../../../session-gate";
import { NewTicketPage } from "./new-ticket-form";

export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/support/new`}>
      <NewTicketPage orgId={orgId} />
    </SessionGate>
  );
}
