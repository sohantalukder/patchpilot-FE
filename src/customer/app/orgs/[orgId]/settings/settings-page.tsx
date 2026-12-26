"use client";

import { Section } from "@patchpilot/ui/page";

import { RenameOrganizationForm } from "../rename-organization-form";
import { SettingsScreen } from "./settings-screen";

/** Settings > General: the organization's name. */
export function SettingsPage({ orgId }: { orgId: string }) {
  return (
    <SettingsScreen orgId={orgId} title="General" description={(org) => `How ${org.name} appears to members and on invitations.`}>
      {(org) => (
        <Section id="display-name" title="Display name" description="Shown to everyone in the organization and on invitations.">
          <RenameOrganizationForm org={org} />
        </Section>
      )}
    </SettingsScreen>
  );
}
