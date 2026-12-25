import { CrashesPage } from "../crashes-page";
import { SessionGate } from "../session-gate";

export default function Page() {
  return (
    <SessionGate returnTo="/crashes">
      <CrashesPage />
    </SessionGate>
  );
}
