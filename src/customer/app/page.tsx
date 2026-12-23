import { ConsoleShell } from "@patchpilot/ui/console-shell";

import { OrganizationList } from "./organization-list";
import { SessionGate } from "./session-gate";
import { StatusPanel } from "./status-panel";

export default function HomePage() {
  return (
    <ConsoleShell surface="Customer console" tone="customer">
      <SessionGate returnTo="/">
        <OrganizationList />
      </SessionGate>
      <section aria-labelledby="system-status-heading" className="mt-12">
        <h2 id="system-status-heading" className="sr-only">
          System status
        </h2>
        <StatusPanel />
      </section>
    </ConsoleShell>
  );
}
