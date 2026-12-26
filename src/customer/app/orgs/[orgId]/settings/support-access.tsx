"use client";

import type { SupportGrant } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, Section } from "@patchpilot/ui/page";
import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { formatTimestamp } from "../../../dates";
import { StepUpNotice } from "../../../step-up-notice";
import { CopyId } from "../apps/[appId]/copy-id";
import { orgKeys } from "../queries";

const durations = [
  { hours: 1, label: "1 hour" },
  { hours: 4, label: "4 hours" },
  { hours: 24, label: "24 hours" },
  { hours: 72, label: "72 hours" },
];

/** Requests per page; the API allows up to 200. */
const pageSize = 50;

const statusLabel: Record<string, string> = { requested: "Waiting", active: "Active", expired: "Ended", declined: "Declined", revoked: "Revoked" };

/**
 * Support access (ADR-0020): PatchPilot support asks, an owner allows read-only access for a few hours or declines,
 * and owners or admins can end it at any time. Staff never see members, tokens, signing keys or invoices.
 */
export function SupportAccess({ orgId, isOwner }: { orgId: string; isOwner: boolean }) {
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const pages = usePageTokens(JSON.stringify([query]));
  const grants = useQuery({
    queryKey: [...orgKeys.supportGrants(orgId), query, pages.token],
    queryFn: () => api.support.listGrants({ organizationId: orgId, pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  return (
    <Section
      id="support-access"
      title="Support access"
      description="PatchPilot support can ask to see this organization's apps, channels, deployments and activity, read-only and only for as long as an owner allows. They never see members, API tokens, signing keys or invoices."
      action={<SearchField label="Search by who, purpose or status" value={search} onChange={setSearch} />}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        When support asks which organization this is, share its ID:
        <CopyId id={orgId} what="organization" />
      </div>
      <div>
        {grants.isError ? (
          <LoadError what="support access" onRetry={() => void grants.refetch()} retrying={grants.isFetching} />
        ) : grants.isPending ? (
          <Loading label="Loading support access…" shape="rows" />
        ) : grants.data.grants.length === 0 ? (
          query ? <EmptyState title="Nothing matches.">Try part of a name, the purpose, or a word like “active”.</EmptyState> : <EmptyState title="No support requests." />
        ) : (
          <div aria-busy={grants.isFetching}>
            <ul className="divide-y rounded-md border">
              {grants.data.grants.map((g) => (
                <GrantRow key={g.id} orgId={orgId} grant={g} isOwner={isOwner} />
              ))}
            </ul>
            <Pager page={pages.page} nextToken={grants.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={grants.isFetching} />
          </div>
        )}
      </div>
    </Section>
  );
}

/** One request or grant with the owner's Allow and Decline, or Revoke while active; onDone also runs after each. */
export function GrantRow({ orgId, grant: g, isOwner, onDone }: { orgId: string; grant: SupportGrant; isOwner: boolean; onDone?: () => void }) {
  const client = useQueryClient();
  const [hours, setHours] = useState(4);
  const done = () => {
    void client.invalidateQueries({ queryKey: orgKeys.supportGrants(orgId) });
    onDone?.();
  };
  const ids = { organizationId: orgId, grantId: g.id };
  const approve = useMutation({ mutationFn: () => api.support.approveGrant({ ...ids, hours }), onSuccess: done });
  const decline = useMutation({ mutationFn: () => api.support.declineGrant(ids), onSuccess: done });
  const revoke = useMutation({ mutationFn: () => api.support.revokeGrant(ids), onSuccess: done });
  const failed = approve.error ?? decline.error ?? revoke.error;
  const asked = formatTimestamp(g.requestTime);
  const ends = formatTimestamp(g.expireTime);
  const busy = approve.isPending || decline.isPending || revoke.isPending;

  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium">
            {g.staffName} <Badge variant={g.status === "active" ? "success" : g.status === "requested" ? "warning" : "secondary"}>{statusLabel[g.status] ?? g.status}</Badge>
          </p>
          <p className="text-sm text-muted-foreground">{g.purpose}</p>
          <p className="text-xs text-muted-foreground">
            {asked ? (
              <>
                Asked <time dateTime={asked.iso}>{asked.text}</time>
              </>
            ) : null}
            {ends && g.status === "active" ? (
              <>
                {" · "}access ends <time dateTime={ends.iso}>{ends.text}</time>
              </>
            ) : null}
          </p>
        </div>
        {g.status === "active" ? <ConfirmButton label="Revoke" confirmLabel="End access now" onConfirm={() => revoke.mutate()} pending={revoke.isPending} /> : null}
      </div>
      {g.status === "requested" ? (
        isOwner ? (
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm text-muted-foreground" htmlFor={`hours-${g.id}`}>
              Allow for
            </label>
            <select id={`hours-${g.id}`} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="h-9 rounded-md border bg-background px-2 text-sm">
              {durations.map((d) => (
                <option key={d.hours} value={d.hours}>
                  {d.label}
                </option>
              ))}
            </select>
            <button type="button" className={buttonClass.primary} disabled={busy} onClick={() => approve.mutate()}>
              Allow access
            </button>
            <button type="button" className={buttonClass.secondary} disabled={busy} onClick={() => decline.mutate()}>
              Decline
            </button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Waiting for an owner to allow or decline.</p>
        )
      ) : null}
      {failed ? (
        rpcCode(failed) === "failed_precondition" ? (
          <StepUpNotice returnTo={window.location.pathname} then="allow or decline" />
        ) : (
          <p role="alert" className="text-sm text-destructive">
            {actionErrorMessage(failed, { not_found: "This request has already been decided or has ended.", permission_denied: "Only owners allow or decline support access." })}
          </p>
        )
      ) : null}
    </li>
  );
}
