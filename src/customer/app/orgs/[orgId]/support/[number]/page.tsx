import { SessionGate } from "../../../../session-gate";
import { TicketPage } from "./ticket-thread";

export default async function Page({ params }: { params: Promise<{ orgId: string; number: string }> }) {
  const { orgId, number } = await params;
  return (
    <SessionGate returnTo={`/orgs/${encodeURIComponent(orgId)}/support/${encodeURIComponent(number)}`}>
      <TicketPage orgId={orgId} number={Number.parseInt(number, 10) || 0} />
    </SessionGate>
  );
}
