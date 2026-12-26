"use client";

import { EmailAlerts } from "./email-alerts";
import { SettingsScreen } from "./settings-screen";

/** Settings > Notifications. */
export function NotificationsPage({ orgId }: { orgId: string }) {
  return (
    <SettingsScreen orgId={orgId} title="Notifications" description={(org) => `Which emails you get about ${org.name}. Only you see and change these.`} audience="everyone">
      {() => <EmailAlerts orgId={orgId} />}
    </SettingsScreen>
  );
}
