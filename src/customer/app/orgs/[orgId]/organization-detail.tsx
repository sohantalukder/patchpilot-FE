"use client";

import { PageHeader } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";

import { canManage } from "../../permissions";
import { roleLabel } from "../../role-label";
import { AppsSection } from "./apps-section";
import { OrgPage } from "./org-page";
import { listMembers, orgKeys } from "./queries";

/** The organization's home: its name and the caller's role, its apps, and app registration for owners and admins. */
export function OrganizationDetail({ orgId }: { orgId: string }) {
  const members = useQuery({ queryKey: orgKeys.members(orgId), queryFn: () => listMembers(orgId) });
  return (
    <OrgPage orgId={orgId}>
      {(org) => (
        <div className="space-y-8">
          <PageHeader
            title={org.name}
            description={
              <>
                <span className="text-muted-foreground">Your role: </span>
                <span className="font-medium text-foreground">{roleLabel(org.myRole)}</span>
                {members.data ? ` · ${members.data.length} ${members.data.length === 1 ? "member" : "members"}` : null}
              </>
            }
          />
          <AppsSection orgId={orgId} canRegister={canManage(org.myRole)} />
        </div>
      )}
    </OrgPage>
  );
}
