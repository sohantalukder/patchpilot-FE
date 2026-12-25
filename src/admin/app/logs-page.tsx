"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { TextField } from "@patchpilot/ui/text-field";
import { useInfiniteQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { api } from "./api";
import { canReadDebug, services, statusRanges } from "./debug-rules";
import { formatDateTime } from "./finance-dates";
import { FinanceTable, Td, Th } from "./finance-table";
import { useMe } from "./session";

type Filters = { requestId: string; service: string; status: string; path: string; organizationId: string };
const blank: Filters = { requestId: "", service: "", status: "all", path: "", organizationId: "" };

/** Every API request PatchPilot served, searchable (ADR-0022). Secrets were masked when kept; each search is audited. */
export function LogsPage({ initialRequestId = "" }: { initialRequestId?: string }) {
  const roles = useMe()?.roles ?? [];
  const [draft, setDraft] = useState({ ...blank, requestId: initialRequestId });
  const [filters, setFilters] = useState({ ...blank, requestId: initialRequestId });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setFilters({ ...draft, requestId: draft.requestId.trim(), path: draft.path.trim(), organizationId: draft.organizationId.trim() });
  };
  return (
    <div className="space-y-10">
      <PageHeader title="Logs" description="Every request to the APIs with its response, newest first, kept 14 days. Secrets were masked before they were stored. Searches are audited." />
      {canReadDebug(roles) ? (
        <>
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Search logs">
            <TextField label="Request ID" value={draft.requestId} onChange={(e) => setDraft({ ...draft, requestId: e.target.value })} className="font-mono" spellCheck={false} />
            <label className="space-y-1.5 text-sm">
              <span className="font-medium">Service</span>
              <select value={draft.service} onChange={(e) => setDraft({ ...draft, service: e.target.value })} className="h-9 w-full rounded-md border bg-background px-2">
                <option value="">Any service</option>
                {services.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="font-medium">Status</span>
              <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} className="h-9 w-full rounded-md border bg-background px-2">
                {Object.entries(statusRanges).map(([k, r]) => (
                  <option key={k} value={k}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <TextField label="Path contains" value={draft.path} onChange={(e) => setDraft({ ...draft, path: e.target.value })} spellCheck={false} />
            <TextField label="Organization ID" value={draft.organizationId} onChange={(e) => setDraft({ ...draft, organizationId: e.target.value })} className="font-mono" spellCheck={false} />
            <div className="flex items-end">
              <button type="submit" className={buttonClass.primary}>
                Search
              </button>
            </div>
          </form>
          <Results filters={filters} />
        </>
      ) : (
        <EmptyState title="Security and operations staff only." />
      )}
    </div>
  );
}

function Results({ filters }: { filters: Filters }) {
  const range = statusRanges[filters.status] ?? statusRanges.all!;
  const q = useInfiniteQuery({
    queryKey: ["debug", "requests", filters],
    initialPageParam: BigInt(0),
    queryFn: async ({ pageParam }) =>
      (
        await api.debug.searchRequests({
          requestId: filters.requestId,
          service: filters.service,
          pathContains: filters.path,
          organizationId: filters.organizationId,
          minStatus: range.min,
          maxStatus: range.max,
          beforeId: pageParam,
          pageSize: 100,
        })
      ).requests,
    getNextPageParam: (last) => (last.length === 100 ? last[last.length - 1]!.id : undefined),
  });
  const rows = q.data?.pages.flat() ?? [];
  return (
    <Section id="requests" title="Requests">
      {q.isError ? (
        <LoadError what="logs" onRetry={() => void q.refetch()} retrying={q.isFetching} />
      ) : q.isPending ? (
        <Loading label="Searching logs…" shape="rows" />
      ) : rows.length === 0 ? (
        <EmptyState title="No requests match." />
      ) : (
        <>
          <FinanceTable
            minWidth="56rem"
            head={
              <>
                <Th>When</Th>
                <Th>Service</Th>
                <Th>Request</Th>
                <Th>Status</Th>
                <Th className="text-right">Time</Th>
              </>
            }
          >
            {rows.map((r) => (
              <tr key={r.id.toString()} className="border-b last:border-0">
                <Td className="whitespace-nowrap">{formatDateTime(r.occurTime)}</Td>
                <Td>{r.service}</Td>
                <Td className="max-w-md truncate font-mono text-[13px]">
                  <Link href={`/logs/${r.id}`} className="underline-offset-4 hover:underline">
                    {r.method} {r.path}
                  </Link>
                </Td>
                <Td>
                  <Badge variant={r.status >= 500 ? "warning" : r.status >= 400 ? "secondary" : "success"}>{r.status}</Badge>
                </Td>
                <Td className="text-right font-mono text-[13px]">{r.durationMs} ms</Td>
              </tr>
            ))}
          </FinanceTable>
          {q.hasNextPage ? (
            <button type="button" className={`mt-4 ${buttonClass.secondary}`} disabled={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
              {q.isFetchingNextPage ? "Loading…" : "Older requests"}
            </button>
          ) : null}
        </>
      )}
    </Section>
  );
}
