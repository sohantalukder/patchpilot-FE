"use client";

import { PageHeader } from "@patchpilot/ui/page";

import { canManage } from "../../../permissions";
import { Invitations } from "../invitations";
import { MemberList } from "../member-list";
import { OrgPage } from "../org-page";

/** Members for everyone in the organization; invitations for owners and admins. */
export function MembersPage({ orgId }: { orgId: string }) {
  return (
    <OrgPage orgId={orgId}>
      {(org) => (
        <div className="space-y-10">
          <PageHeader title="Members" description={`People in ${org.name} and what each of them can do.`} />
          <MemberList orgId={orgId} myRole={org.myRole} />
          {canManage(org.myRole) ? <Invitations orgId={orgId} myRole={org.myRole} /> : null}
        </div>
      )}
    </OrgPage>
  );
}
