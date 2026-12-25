import { SessionGate } from "../session-gate";
import { TicketsPage } from "../tickets-page";

export default function Page() {
  return (
    <SessionGate returnTo="/tickets">
      <TicketsPage />
    </SessionGate>
  );
}
