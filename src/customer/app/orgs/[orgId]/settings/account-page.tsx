"use client";

import { AccountDetails } from "./account-details";
import { SettingsScreen } from "./settings-screen";

/** Settings > Account: your name, username and email. */
export function AccountPage({ orgId }: { orgId: string }) {
  return (
    <SettingsScreen orgId={orgId} title="Account" description={() => "Your own details, the same in every organization."} audience="everyone">
      {() => <AccountDetails orgId={orgId} />}
    </SettingsScreen>
  );
}
