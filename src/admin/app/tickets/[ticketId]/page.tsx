import { SessionGate } from "../../session-gate";
import { TicketView } from "../../ticket-view";

export default async function Page({ params }: { params: Promise<{ ticketId: string }> }) {
  const { ticketId } = await params;
  return (
    <SessionGate returnTo={`/tickets/${encodeURIComponent(ticketId)}`}>
      <TicketView ticketId={ticketId} />
    </SessionGate>
  );
}
