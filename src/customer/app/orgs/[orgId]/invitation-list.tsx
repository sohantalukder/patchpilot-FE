"use client";

import type { Invitation } from "@patchpilot/api/customer";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { LoadError } from "@patchpilot/ui/load-error";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { formatTimestamp } from "../../dates";
import { roleLabel } from "../../role-label";
import { useEndSessionOnUnauthenticated } from "../../session";
import { listInvitations, orgKeys } from "./queries";

/** Invitations that can still be accepted, each revocable. */
export function InvitationList({ orgId }: { orgId: string }) {
  const invitations = useQuery({ queryKey: orgKeys.invitations(orgId), queryFn: () => listInvitations(orgId) });
  useEndSessionOnUnauthenticated(invitations.error);

  if (invitations.isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        Loading invitations…
      </p>
    );
  }
  if (invitations.isError) {
    return <LoadError what="the invitations" onRetry={() => void invitations.refetch()} retrying={invitations.isFetching} />;
  }
  if (invitations.data.length === 0) {
    return <p className="text-sm text-muted-foreground">No pending invitations.</p>;
  }
  return (
    <ul aria-label="Pending invitations" className="divide-y divide-border rounded-lg border border-border bg-card">
      {invitations.data.map((inv) => (
        <InvitationRow key={inv.id} orgId={orgId} invitation={inv} />
      ))}
    </ul>
  );
}

function InvitationRow({ orgId, invitation }: { orgId: string; invitation: Invitation }) {
  const client = useQueryClient();
  const revoke = useMutation({
    mutationFn: () => api.organizations.revokeInvitation({ organizationId: orgId, invitationId: invitation.id }),
    onSuccess: () => client.invalidateQueries({ queryKey: orgKeys.invitations(orgId) }),
  });
  useEndSessionOnUnauthenticated(revoke.error);
  const expires = formatTimestamp(invitation.expireTime);
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
      <div className="min-w-0">
        <p className="break-all font-medium">{invitation.email}</p>
        <p className="text-sm text-muted-foreground">
          {roleLabel(invitation.role)}
          {expires ? (
            <>
              {" · "}Expires <time dateTime={expires.iso}>{expires.text}</time>
            </>
          ) : null}
        </p>
        {revoke.isError ? (
          <p role="alert" className="mt-1 text-sm text-destructive">
            {actionErrorMessage(revoke.error)}
          </p>
        ) : null}
      </div>
      <ConfirmButton label="Revoke" confirmLabel={`Revoke for ${invitation.email}`} onConfirm={() => revoke.mutate()} pending={revoke.isPending} />
    </li>
  );
}
