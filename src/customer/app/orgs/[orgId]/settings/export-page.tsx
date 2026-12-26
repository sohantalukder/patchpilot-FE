"use client";

import { OrganizationExport } from "./organization-export";
import { SettingsScreen } from "./settings-screen";

/** Settings > Data export. */
export function ExportPage({ orgId }: { orgId: string }) {
  return (
    <SettingsScreen orgId={orgId} title="Data export" description={(org) => `Download a copy of everything in ${org.name}.`} managersOnly={true}>
      {() => <OrganizationExport orgId={orgId} />}
    </SettingsScreen>
  );
}
