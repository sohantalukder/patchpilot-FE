import { AuditPage } from "../audit-page";
import { SessionGate } from "../session-gate";

export default function Page() {
  return (
    <SessionGate returnTo="/audit">
      <AuditPage />
    </SessionGate>
  );
}
