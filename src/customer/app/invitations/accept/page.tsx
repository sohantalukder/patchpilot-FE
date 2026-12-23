import { ConsoleShell } from "@patchpilot/ui/console-shell";

import { AcceptInvitationPage } from "./accept-invitation-page";

export default function Page() {
  return (
    <ConsoleShell surface="Customer console" tone="customer">
      <AcceptInvitationPage />
    </ConsoleShell>
  );
}
