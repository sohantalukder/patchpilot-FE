import { SessionGate } from "../session-gate";
import { SupportPage } from "../support-page";

export default function Page() {
  return (
    <SessionGate returnTo="/support">
      <SupportPage />
    </SessionGate>
  );
}
