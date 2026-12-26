"use client";

import type { Role } from "@patchpilot/api/customer";
import { Section } from "@patchpilot/ui/page";
import { SearchField } from "@patchpilot/ui/search-field";
import { useState } from "react";

import { InvitationList } from "./invitation-list";
import { InviteForm } from "./invite-form";

/** Owners' and admins' invitation tools: invite by email, then see and revoke pending invitations. */
export function Invitations({ orgId, myRole }: { orgId: string; myRole: Role }) {
  const [search, setSearch] = useState("");
  return (
    <>
      <Section id="invite" title="Invite people" description="They get a link that works once, for 7 days, and only for the address you enter. Pick the smallest role that lets them do their job.">
        <InviteForm orgId={orgId} myRole={myRole} />
      </Section>
      <Section
        id="invitations"
        title="Pending invitations"
        description="Invitations nobody has accepted yet. Revoke one to stop its link working."
        action={<SearchField label="Search by email or role" value={search} onChange={setSearch} />}
      >
        <InvitationList orgId={orgId} search={search} />
      </Section>
    </>
  );
}
