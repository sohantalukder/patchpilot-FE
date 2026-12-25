"use client";

import type { Invitation } from "@patchpilot/api/customer";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@patchpilot/ui/components/badge";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { formatTimestamp } from "../../dates";
import { listStyle } from "../../list-styles";
import { roleLabel } from "../../role-label";
import { useEndSessionOnUnauthenticated } from "../../session";
import { listInvitations, orgKeys } from "./queries";

const cols = "md:grid-cols-[minmax(0,1fr)_9rem_9rem_minmax(9rem,auto)]";

/** Invitations that can still be accepted, each revocable. */
export function InvitationList({ orgId }: { orgId: string }) {
  const invitations = useQuery({ queryKey: orgKeys.invitations(orgId), queryFn: () => listInvitations(orgId) });
  useEndSessionOnUnauthenticated(invitations.error);

  if (invitations.isPending) {
    return (
      <Loading label="Loading invitations…" shape="rows" />
    );
  }
  if (invitations.isError) {
    return <LoadError what="the invitations" onRetry={() => void invitations.refetch()} retrying={invitations.isFetching} />;
  }
  if (invitations.data.length === 0) {
    return <EmptyState title="No pending invitations." />;
  }
  return (
    <div className={listStyle.frame}>
      <div aria-hidden className={`${listStyle.head} ${cols}`}>
        <span>Email</span>
        <span>Role</span>
        <span>Expires</span>
        <span className="text-right">Actions</span>
      </div>
      <ul aria-label="Pending invitations">
        {invitations.data.map((inv) => (
          <InvitationRow key={inv.id} orgId={orgId} invitation={inv} />
        ))}
      </ul>
    </div>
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
    <li className={`${listStyle.row} ${cols} border-t first:border-t-0`}>
      <div className="min-w-0">
        <p className="break-all font-semibold">{invitation.email}</p>
        {revoke.isError ? (
          <p role="alert" className="mt-1 text-sm text-destructive">
            {actionErrorMessage(revoke.error)}
          </p>
        ) : null}
      </div>
      <div>
        <Badge variant="neutral">{roleLabel(invitation.role)}</Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        {expires ? (
          <>
            <span className="md:sr-only">Expires </span>
            <time dateTime={expires.iso} className="font-mono text-[13px]">
              {expires.text}
            </time>
          </>
        ) : null}
      </p>
      <div className="flex md:justify-end">
        <ConfirmButton label="Revoke" confirmLabel={`Revoke for ${invitation.email}`} onConfirm={() => revoke.mutate()} pending={revoke.isPending} />
      </div>
    </li>
  );
}
