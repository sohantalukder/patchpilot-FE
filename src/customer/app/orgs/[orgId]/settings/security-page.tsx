"use client";

import { AccountSecurity } from "./account-security";
import { SettingsScreen } from "./settings-screen";

/** Settings > Security. */
export function SecurityPage({ orgId }: { orgId: string }) {
  return (
    <SettingsScreen orgId={orgId} title="Security" description={() => "Your own sign-in and sessions, the same in every organization."} managersOnly={false}>
      {() => <AccountSecurity />}
    </SettingsScreen>
  );
}
