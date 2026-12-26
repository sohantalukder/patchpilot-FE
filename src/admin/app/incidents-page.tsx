"use client";

import type { DeploymentHold } from "@patchpilot/api/admin";
import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { TextField } from "@patchpilot/ui/text-field";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { api } from "./api";
import { formatDateTime } from "./finance-dates";
import { FinanceTable, Td, Th } from "./finance-table";
import { canHold, canReadHolds, canRelease } from "./incident-rules";
import { useMe } from "./session";
import { pageSize, useSearchPages } from "./use-search-pages";

const holdsKey = ["incidents", "holds"] as const;

const errors: Partial<Record<string, string>> = {
  not_found: "No active deployment with those IDs. It may already be paused, withdrawn or held.",
  invalid_argument: "Check the IDs, and give a reason of 10 to 500 characters.",
  permission_denied: "Your roles don't allow this.",
};

/**
 * Incident holds (ADR-0021): pause one active deployment in an emergency. The customer can't resume it until security
 * releases the hold, can still withdraw it, and sees who held it and why. Nothing is signed; devices keep what they have.
 */
export function IncidentsPage() {
  const me = useMe();
  const roles = me?.roles ?? [];
  return (
    <div className="space-y-10">
      <PageHeader
        title="Incidents"
        description="Hold a deployment paused when it is hurting users. New installations stop getting it; the customer sees your reason and can't resume until security releases the hold."
      />
      {canReadHolds(roles) ? (
        <>
          {canHold(roles) ? <HoldForm /> : null}
          <Holds canRelease={canRelease(roles)} />
        </>
      ) : (
        <EmptyState title="Security, operations and staff admins only." />
      )}
    </div>
  );
}

function HoldForm() {
  const client = useQueryClient();
  const [orgId, setOrgId] = useState("");
  const [deploymentId, setDeploymentId] = useState("");
  const [reason, setReason] = useState("");
  const hold = useMutation({
    mutationFn: () => api.incidents.holdDeployment({ organizationId: orgId.trim(), deploymentId: deploymentId.trim(), reason: reason.trim() }),
    onSuccess: () => {
      setOrgId("");
      setDeploymentId("");
      setReason("");
      void client.invalidateQueries({ queryKey: holdsKey });
    },
  });
  const ready = orgId.trim() && deploymentId.trim() && reason.trim().length >= 10;
  return (
    <Section id="hold" title="Hold a deployment" description="The organization and deployment IDs come from the customer, a support view or an alert.">
      <div className="max-w-xl space-y-4">
        <TextField label="Organization ID" value={orgId} onChange={(e) => setOrgId(e.target.value)} autoComplete="off" spellCheck={false} className="font-mono" />
        <TextField label="Deployment ID" value={deploymentId} onChange={(e) => setDeploymentId(e.target.value)} autoComplete="off" spellCheck={false} className="font-mono" />
        <TextField label="Reason" hint="10 to 500 characters. The customer reads this." value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
        {ready ? (
          <ConfirmButton label="Hold deployment" confirmLabel="Hold it paused now" onConfirm={() => hold.mutate()} pending={hold.isPending} />
        ) : (
          <button type="button" className={buttonClass.secondary} disabled>
            Hold deployment
          </button>
        )}
        {hold.isSuccess ? <p role="status" className="text-sm text-muted-foreground">Held. It&apos;s paused for new installations and listed below.</p> : null}
        {hold.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {errors[rpcCode(hold.error)] ?? "That didn't work. Try again."}
          </p>
        ) : null}
      </div>
    </Section>
  );
}

function Holds({ canRelease }: { canRelease: boolean }) {
  const { search, setSearch, query, pages } = useSearchPages();
  const holds = useQuery({
    queryKey: [...holdsKey, query, pages.token],
    queryFn: () => api.incidents.listHolds({ pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  return (
    <Section id="holds" title="Holds" description="Open holds first, then the latest released ones." action={<SearchField label="Search by reason or who held it" value={search} onChange={setSearch} />}>
      <div>
        {holds.isError ? (
          <LoadError what="holds" onRetry={() => void holds.refetch()} retrying={holds.isFetching} />
        ) : holds.isPending ? (
          <Loading label="Loading holds…" shape="rows" />
        ) : holds.data.holds.length === 0 ? (
          query ? <EmptyState title="Nothing matches.">Try part of a reason or a staff name.</EmptyState> : <EmptyState title="No holds." />
        ) : (
          <div aria-busy={holds.isFetching}>
            <FinanceTable
              minWidth="56rem"
              head={
                <>
                  <Th>Held</Th>
                  <Th>Organization · deployment</Th>
                  <Th>Reason</Th>
                  <Th>Status</Th>
                  <Th>
                    <span className="sr-only">Release</span>
                  </Th>
                </>
              }
            >
              {holds.data.holds.map((h) => (
                <HoldRow key={h.id} hold={h} canRelease={canRelease} />
              ))}
            </FinanceTable>
            <Pager page={pages.page} nextToken={holds.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={holds.isFetching} />
          </div>
        )}
      </div>
    </Section>
  );
}

function HoldRow({ hold: h, canRelease }: { hold: DeploymentHold; canRelease: boolean }) {
  const client = useQueryClient();
  const [note, setNote] = useState("");
  const release = useMutation({
    mutationFn: () => api.incidents.releaseHold({ holdId: h.id, note: note.trim() }),
    onSuccess: () => void client.invalidateQueries({ queryKey: holdsKey }),
  });
  const open = !h.releaseTime;
  return (
    <tr className="border-b align-top last:border-0">
      <Td>
        {formatDateTime(h.holdTime)}
        <div className="text-xs text-muted-foreground">{h.staffName}</div>
      </Td>
      <Td className="font-mono text-[13px]">
        {h.organizationId}
        <div>{h.deploymentId}</div>
      </Td>
      <Td className="max-w-xs">
        {h.reason}
        {h.releaseNote ? <div className="mt-1 text-xs text-muted-foreground">Released: {h.releaseNote}</div> : null}
      </Td>
      <Td>
        <Badge variant={open ? "warning" : "secondary"}>{open ? "Holding" : "Released"}</Badge>
      </Td>
      <Td className="text-right">
        {open && canRelease ? (
          <div className="flex min-w-56 flex-col items-end gap-2">
            <label className="sr-only" htmlFor={`note-${h.id}`}>
              Why it is safe to release
            </label>
            <input
              id={`note-${h.id}`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Why it is safe to release"
              maxLength={500}
              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            />
            <button type="button" className={buttonClass.secondary} disabled={!note.trim() || release.isPending} onClick={() => release.mutate()}>
              {release.isPending ? "Releasing…" : "Release"}
            </button>
            {release.isError ? (
              <p role="alert" className="text-xs text-destructive">
                {errors[rpcCode(release.error)] ?? "That didn't work. Try again."}
              </p>
            ) : null}
          </div>
        ) : null}
      </Td>
    </tr>
  );
}
