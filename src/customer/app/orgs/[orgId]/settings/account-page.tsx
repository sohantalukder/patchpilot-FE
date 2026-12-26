"use client";

import { AccountDetails } from "./account-details";
import { SettingsScreen } from "./settings-screen";

/** Settings > Account: your name, username, email and password. */
export function AccountPage({ orgId }: { orgId: string }) {
  return (
    <SettingsScreen orgId={orgId} title="Account" description={() => "Your own details, the same in every organization."} managersOnly={false}>
      {() => (
        <div className="space-y-8">
          <AccountDetails />
        </div>
      )}
    </SettingsScreen>
  );
}
