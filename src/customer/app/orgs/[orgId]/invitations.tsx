"use client";

import type { Role } from "@patchpilot/api/customer";

import { InvitationList } from "./invitation-list";
import { InviteForm } from "./invite-form";

/** Owners' and admins' invitation tools: invite by email, then see and revoke pending invitations. */
export function Invitations({ orgId, myRole }: { orgId: string; myRole: Role }) {
  return (
    <section aria-labelledby="invitations-heading" className="space-y-4">
      <h2 id="invitations-heading" className="font-heading text-lg font-semibold">
        Invitations
      </h2>
      <InviteForm orgId={orgId} myRole={myRole} />
      <InvitationList orgId={orgId} />
    </section>
  );
}
