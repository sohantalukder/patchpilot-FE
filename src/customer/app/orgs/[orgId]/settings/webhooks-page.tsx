"use client";

import { Webhooks } from "./webhooks";
import { SettingsScreen } from "./settings-screen";

/** Settings > Webhooks. */
export function WebhooksPage({ orgId }: { orgId: string }) {
  return (
    <SettingsScreen orgId={orgId} title="Webhooks" description={(org) => `Alerts ${org.name} sends to your own systems.`} managersOnly={true}>
      {() => <Webhooks orgId={orgId} />}
    </SettingsScreen>
  );
}
