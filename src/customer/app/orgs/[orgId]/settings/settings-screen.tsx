"use client";

import type { Organization } from "@patchpilot/api/customer";
import { EmptyState, PageHeader } from "@patchpilot/ui/page";
import type { ReactNode } from "react";

import { canManage } from "../../../permissions";
import { OrgPage } from "../org-page";

/** One Settings screen: its title and line, then its content; managersOnly screens tell other members why they're empty. */
export function SettingsScreen({ orgId, title, description, managersOnly = true, children }: {
  orgId: string;
  title: string;
  description: (org: Organization) => string;
  managersOnly?: boolean;
  children: (org: Organization) => ReactNode;
}) {
  return (
    <OrgPage orgId={orgId}>
      {(org) => (
        <div className="space-y-8">
          <PageHeader title={title} description={description(org)} />
          {!managersOnly || canManage(org.myRole) ? children(org) : <EmptyState title="Only owners and admins change organization settings." />}
        </div>
      )}
    </OrgPage>
  );
}
