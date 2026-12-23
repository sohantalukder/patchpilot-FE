import { ConsoleShell } from "@patchpilot/ui/console-shell";

import { SessionGate } from "./session-gate";
import { StaffHome } from "./staff-home";
import { StatusPanel } from "./status-panel";

export default function HomePage() {
  return (
    <ConsoleShell surface="Staff console" tone="staff">
      <SessionGate returnTo="/">
        <StaffHome />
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
