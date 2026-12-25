import { FinancePage } from "../finance-page";
import { SessionGate } from "../session-gate";

export default function Page() {
  return (
    <SessionGate returnTo="/finance">
      <FinancePage />
    </SessionGate>
  );
}
