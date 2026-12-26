"use client";

import { Role } from "@patchpilot/api/customer";
import { Section, EmptyState, PageHeader } from "@patchpilot/ui/page";

import { canManage } from "../../../permissions";
import { AccountSecurity } from "./account-security";
import { OrgPage } from "../org-page";
import { RenameOrganizationForm } from "../rename-organization-form";
import { OrganizationExport } from "./organization-export";
import { SupportAccess } from "./support-access";
import { Webhooks } from "./webhooks";

/** Your own account security for every member, then organization settings for owners and admins. */
export function SettingsPage({ orgId }: { orgId: string }) {
  return (
    <OrgPage orgId={orgId}>
      {(org) => (
        <div className="space-y-8">
          <PageHeader title="Settings" description={`Your account, and settings for ${org.name}.`} />
          <AccountSecurity />
          {canManage(org.myRole) ? (
            <>
              <Section id="display-name" title="Display name" description="Shown to everyone in the organization and on invitations.">
                <RenameOrganizationForm org={org} />
              </Section>
              <SupportAccess orgId={orgId} isOwner={org.myRole === Role.OWNER} />
              <Webhooks orgId={orgId} />
              <OrganizationExport orgId={orgId} />
            </>
          ) : (
            <EmptyState title="Only owners and admins change organization settings." />
          )}
        </div>
      )}
    </OrgPage>
  );
}
