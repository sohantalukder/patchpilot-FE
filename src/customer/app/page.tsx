import { ConsoleShell } from "@patchpilot/ui/console-shell";

import { StatusPanel } from "./status-panel";

export default function HomePage() {
  return (
    <ConsoleShell surface="Customer console" tone="customer">
      <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">System status</h1>
      <p className="mt-2 max-w-prose leading-7 text-muted-foreground">
        Live readiness of the API this console uses. Sign-in and the rest of the console arrive in the next milestones.
      </p>
      <div className="mt-8">
        <StatusPanel />
      </div>
    </ConsoleShell>
  );
}
