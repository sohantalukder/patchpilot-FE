"use client";

import type { Invitation } from "@patchpilot/api/customer";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@patchpilot/ui/components/badge";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { LoadError } from "@patchpilot/ui/load-error";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { formatTimestamp } from "../../dates";
import { listStyle } from "../../list-styles";
import { roleLabel } from "../../role-label";
import { useEndSessionOnUnauthenticated } from "../../session";
import { orgKeys } from "./queries";

const cols = "md:grid-cols-[minmax(0,1fr)_9rem_9rem_minmax(9rem,auto)]";

/** Invitations per page; the API allows up to 200. */
const pageSize = 50;

/** Invitations that can still be accepted, oldest first and searchable, each revocable. */
export function InvitationList({ orgId, search }: { orgId: string; search: string }) {
  const query = useDebouncedValue(search.trim());
  const pages = usePageTokens(JSON.stringify([query]));
  const invitations = useQuery({
    queryKey: [...orgKeys.invitations(orgId), query, pages.token],
    queryFn: () => api.organizations.listInvitations({ organizationId: orgId, pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  useEndSessionOnUnauthenticated(invitations.error);

  if (invitations.isPending) {
    return (
      <Loading label="Loading invitations…" shape="rows" />
    );
  }
  if (invitations.isError) {
    return <LoadError what="the invitations" onRetry={() => void invitations.refetch()} retrying={invitations.isFetching} />;
  }
  if (invitations.data.invitations.length === 0 && !query) {
    return <EmptyState title="No pending invitations." />;
  }
  return (
    <div className="space-y-3">
      {invitations.data.invitations.length === 0 ? (
        <EmptyState title="Nothing matches.">Try part of an email address or a role.</EmptyState>
      ) : (
        <div aria-busy={invitations.isFetching}>
          <div className={listStyle.frame}>
            <div aria-hidden className={`${listStyle.head} ${cols}`}>
              <span>Email</span>
              <span>Role</span>
              <span>Expires</span>
              <span className="text-right">Actions</span>
            </div>
            <ul aria-label="Pending invitations">
              {invitations.data.invitations.map((inv) => (
                <InvitationRow key={inv.id} orgId={orgId} invitation={inv} />
              ))}
            </ul>
          </div>
          <Pager page={pages.page} nextToken={invitations.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={invitations.isFetching} />
        </div>
      )}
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
