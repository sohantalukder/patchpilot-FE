"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { TextField } from "@patchpilot/ui/text-field";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { api } from "./api";
import { formatDateTime } from "./finance-dates";
import { FinanceTable, Td, Th } from "./finance-table";
import { useMe } from "./session";
import { canUseSupport, grantStatusLabel } from "./support-rules";
import { pageSize, useSearchPages } from "./use-search-pages";

export const supportKey = ["support", "mine"] as const;

/**
 * Support access (ADR-0020): ask an organization for read-only access with a reason its owners will read, then open
 * the organization while an owner's consent lasts. Nothing about an organization is visible without it.
 */
export function SupportPage() {
  const me = useMe();
  const roles = me?.roles ?? [];
  return (
    <div className="space-y-10">
      <PageHeader
        title="Support access"
        description="Ask a customer's owners for read-only access to their organization. They see your name and reason, choose how long, and can end it at any time. Every view is in their audit log."
      />
      {canUseSupport(roles) ? (
        <>
          <RequestForm />
          <MyGrants />
        </>
      ) : (
        <EmptyState title="Support staff only.">Ask a staff admin for the support role if your work needs it.</EmptyState>
      )}
    </div>
  );
}

function RequestForm() {
  const client = useQueryClient();
  const [orgId, setOrgId] = useState("");
  const [purpose, setPurpose] = useState("");
  const ask = useMutation({
    mutationFn: () => api.support.requestAccess({ organizationId: orgId.trim(), purpose: purpose.trim() }),
    onSuccess: () => {
      setOrgId("");
      setPurpose("");
      void client.invalidateQueries({ queryKey: supportKey });
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask.mutate();
  };
  const tooShort = purpose.trim().length > 0 && purpose.trim().length < 10;
  return (
    <Section id="request" title="Ask for access" description="The customer copies the organization ID from Settings → Support access.">
      <form onSubmit={submit} className="max-w-xl space-y-4">
        <TextField label="Organization ID" value={orgId} onChange={(e) => setOrgId(e.target.value)} required autoComplete="off" spellCheck={false} className="font-mono" />
        <TextField
          label="Reason"
          hint="10 to 500 characters. The owners read this before they decide."
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          maxLength={500}
          required
          error={tooShort ? "Say a little more: at least 10 characters." : undefined}
        />
        <button type="submit" className={buttonClass.primary} disabled={ask.isPending || !orgId.trim() || purpose.trim().length < 10}>
          {ask.isPending ? "Asking…" : "Ask the owners"}
        </button>
        {ask.isSuccess ? <p role="status" className="text-sm text-muted-foreground">Asked. The owners see it under Settings; it shows here once they decide.</p> : null}
        {ask.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {rpcMessage(ask.error)}
          </p>
        ) : null}
      </form>
    </Section>
  );
}

const askErrors: Partial<Record<string, string>> = {
  already_exists: "You already have an open request or access for this organization.",
  not_found: "No organization has that ID.",
  invalid_argument: "The reason must be 10 to 500 characters.",
  permission_denied: "Only support staff ask for access.",
};

function rpcMessage(err: unknown): string {
  return askErrors[rpcCode(err)] ?? "That didn't work. Try again.";
}

function MyGrants() {
  const { search, setSearch, query, pages } = useSearchPages();
  const grants = useQuery({
    queryKey: [...supportKey, query, pages.token],
    queryFn: () => api.support.listMyGrants({ pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  return (
    <Section id="mine" title="Your requests" description="Newest first. Organization names show only while access is active." action={<SearchField label="Search by organization, reason or status" value={search} onChange={setSearch} />}>
      <div>
        {grants.isError ? (
          <LoadError what="your requests" onRetry={() => void grants.refetch()} retrying={grants.isFetching} />
        ) : grants.isPending ? (
          <Loading label="Loading your requests…" shape="rows" />
        ) : grants.data.grants.length === 0 ? (
          query ? <EmptyState title="Nothing matches.">Try part of an organization name, a reason or a status.</EmptyState> : <EmptyState title="No requests yet." />
        ) : (
          <div aria-busy={grants.isFetching}>
            <FinanceTable
              head={
                <>
                  <Th>Organization</Th>
                  <Th>Reason</Th>
                  <Th>Status</Th>
                  <Th>Access ends</Th>
                  <Th>
                    <span className="sr-only">Open</span>
                  </Th>
                </>
              }
            >
              {grants.data.grants.map((g) => (
                <tr key={g.id} className="border-b last:border-0">
                  <Td className="font-mono text-[13px]">{g.organizationName || g.organizationId}</Td>
                  <Td className="max-w-xs truncate" title={g.purpose}>
                    {g.purpose}
                  </Td>
                  <Td>
                    <Badge variant={g.status === "active" ? "success" : g.status === "requested" ? "warning" : "secondary"}>{grantStatusLabel(g.status)}</Badge>
                  </Td>
                  <Td>{g.status === "active" ? formatDateTime(g.expireTime) : "—"}</Td>
                  <Td className="text-right">
                    {g.status === "active" ? (
                      <Link href={`/support/${encodeURIComponent(g.organizationId)}`} className={buttonClass.secondary}>
                        Open
                      </Link>
                    ) : null}
                  </Td>
                </tr>
              ))}
            </FinanceTable>
            <Pager page={pages.page} nextToken={grants.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={grants.isFetching} />
          </div>
        )}
      </div>
    </Section>
  );
}
