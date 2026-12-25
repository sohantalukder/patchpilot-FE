import { IncidentsPage } from "../incidents-page";
import { SessionGate } from "../session-gate";

export default function Page() {
  return (
    <SessionGate returnTo="/incidents">
      <IncidentsPage />
    </SessionGate>
  );
}
