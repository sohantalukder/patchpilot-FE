"use client";

import { Role } from "@patchpilot/api/customer";

import { SupportAccess } from "./support-access";
import { SettingsScreen } from "./settings-screen";

/** Settings > Support access. */
export function SupportAccessPage({ orgId }: { orgId: string }) {
  return (
    <SettingsScreen orgId={orgId} title="Support access" description={(org) => `When PatchPilot support may look into ${org.name}.`} managersOnly={true}>
      {(org) => <SupportAccess orgId={orgId} isOwner={org.myRole === Role.OWNER} />}
    </SettingsScreen>
  );
}
