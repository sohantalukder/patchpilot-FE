"use client";

import { Section, EmptyState, PageHeader } from "@patchpilot/ui/page";

import { canManage } from "../../../permissions";
import { OrgPage } from "../org-page";
import { RenameOrganizationForm } from "../rename-organization-form";

/** Organization settings, for owners and admins. */
export function SettingsPage({ orgId }: { orgId: string }) {
  return (
    <OrgPage orgId={orgId}>
      {(org) => (
        <div className="space-y-8">
          <PageHeader title="Settings" description={`Settings for ${org.name}.`} />
          {canManage(org.myRole) ? (
            <Section id="display-name" title="Display name" description="Shown to everyone in the organization and on invitations.">
              <RenameOrganizationForm org={org} />
            </Section>
          ) : (
            <EmptyState title="Only owners and admins change organization settings." />
          )}
        </div>
      )}
    </OrgPage>
  );
}
