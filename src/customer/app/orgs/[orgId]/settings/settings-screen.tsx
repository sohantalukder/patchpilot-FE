"use client";

import type { Organization, Role } from "@patchpilot/api/customer";
import { EmptyState, PageHeader } from "@patchpilot/ui/page";
import type { ReactNode } from "react";

import { canManage, canReadBilling } from "../../../permissions";
import { OrgPage } from "../org-page";

/** Who may open a Settings screen, and what everyone else is told instead. */
const audiences = {
  everyone: { allowed: () => true, denied: "" },
  managers: { allowed: canManage, denied: "Only owners and admins change organization settings." },
  billing: { allowed: canReadBilling, denied: "Only owners, admins and billing members see billing." },
} satisfies Record<string, { allowed: (role: Role) => boolean; denied: string }>;

/** One Settings screen: its title and line, then its content, or why it's empty for members it isn't meant for. */
export function SettingsScreen({ orgId, title, description, audience = "managers", actions, children }: {
  orgId: string;
  title: string;
  description: (org: Organization) => string;
  audience?: keyof typeof audiences;
  /** The screen's primary action, beside its title. */
  actions?: (org: Organization) => ReactNode;
  children: (org: Organization) => ReactNode;
}) {
  const { allowed, denied } = audiences[audience];
  return (
    <OrgPage orgId={orgId}>
      {(org) => (
        <div className="space-y-8">
          <PageHeader title={title} description={description(org)} actions={allowed(org.myRole) ? actions?.(org) : null} />
          {allowed(org.myRole) ? children(org) : <EmptyState title={denied} />}
        </div>
      )}
    </OrgPage>
  );
}
