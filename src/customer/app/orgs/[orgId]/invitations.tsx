"use client";

import type { Role } from "@patchpilot/api/customer";
import { Section } from "@patchpilot/ui/page";

import { InvitationList } from "./invitation-list";
import { InviteForm } from "./invite-form";

/** Owners' and admins' invitation tools: invite by email, then see and revoke pending invitations. */
export function Invitations({ orgId, myRole }: { orgId: string; myRole: Role }) {
  return (
    <Section id="invitations" title="Invitations" description="Each link works once, for 7 days, and only for the address it was sent to.">
      <div className="space-y-4">
        <InviteForm orgId={orgId} myRole={myRole} />
        <InvitationList orgId={orgId} />
      </div>
    </Section>
  );
}
