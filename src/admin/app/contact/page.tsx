import { ContactPage } from "../contact-page";
import { SessionGate } from "../session-gate";

export default function Page() {
  return (
    <SessionGate returnTo="/contact">
      <ContactPage />
    </SessionGate>
  );
}
