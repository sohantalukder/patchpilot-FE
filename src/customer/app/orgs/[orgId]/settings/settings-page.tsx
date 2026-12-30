"use client";

import { Section } from "@patchpilot/ui/page";

import { CreateOrganizationForm } from "../../../create-organization-form";
import { Role } from "@patchpilot/api/customer";

import { canManage } from "../../../permissions";
import { RenameOrganizationForm } from "../rename-organization-form";
import { DeleteOrganization } from "./delete-organization";
import { OrganizationProfile } from "./organization-profile";
import { SettingsScreen } from "./settings-screen";
import { YourOrganizations } from "./your-organizations";

/** Settings > General: the organization at a glance, its name, the other organizations you're in, and a new one. */
export function SettingsPage({ orgId }: { orgId: string }) {
  return (
    <SettingsScreen orgId={orgId} title="General" description={(org) => `${org.name} at a glance, and the organizations you belong to.`} audience="everyone">
      {(org) => (
        <div className="space-y-10">
          <OrganizationProfile org={org} />
          {canManage(org.myRole) ? (
            <Section id="display-name" title="Display name" description="Shown to everyone in the organization and on invitations.">
              <RenameOrganizationForm org={org} />
            </Section>
          ) : null}
          <YourOrganizations currentId={org.id} />
          <Section id="create-org" title="Create an organization" description="Start a separate space for another team or client, with its own apps, members and plan. You'll be its owner.">
            <CreateOrganizationForm />
          </Section>
          {org.myRole === Role.OWNER ? <DeleteOrganization org={org} /> : null}
        </div>
      )}
    </SettingsScreen>
  );
}
