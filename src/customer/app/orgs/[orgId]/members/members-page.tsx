"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { UserPlus } from "lucide-react";

import { canManage } from "../../../permissions";
import { Invitations } from "../invitations";
import { MemberList } from "../member-list";
import { SettingsScreen } from "../settings/settings-screen";

/** Settings > Members: everyone in the organization; owners and admins also invite people and manage invitations. */
export function MembersPage({ orgId }: { orgId: string }) {
  return (
    <SettingsScreen
      orgId={orgId}
      title="Members"
      description={(org) => `People in ${org.name} and what each of them can do.`}
      audience="everyone"
      actions={(org) =>
        canManage(org.myRole) ? (
          <a href="#invite" className={buttonClass.primary}>
            <UserPlus aria-hidden />
            Invite people
          </a>
        ) : null
      }
    >
      {(org) => (
        <div className="space-y-10">
          <MemberList orgId={orgId} myRole={org.myRole} />
          {canManage(org.myRole) ? <Invitations orgId={orgId} myRole={org.myRole} /> : null}
        </div>
      )}
    </SettingsScreen>
  );
}
