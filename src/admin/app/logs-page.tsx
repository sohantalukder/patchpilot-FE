"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { TextField } from "@patchpilot/ui/text-field";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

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
  // Typed filters search once typing stops: every search is audited, so not one per key.
  const requestId = useDebouncedValue(draft.requestId.trim());
  const path = useDebouncedValue(draft.path.trim());
  const organizationId = useDebouncedValue(draft.organizationId.trim());
  return (
    <div className="space-y-10">
      <PageHeader title="Logs" description="Every request to the APIs with its response, newest first, kept 14 days. Secrets were masked before they were stored. Searches are audited." />
      {canReadDebug(roles) ? (
        <>
          <form onSubmit={(e) => e.preventDefault()} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Search logs">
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
          </form>
          <Results filters={{ requestId, service: draft.service, status: draft.status, path, organizationId }} />
        </>
      ) : (
        <EmptyState title="Security and operations staff only." />
      )}
    </div>
  );
}

/** Requests per page. */
const pageSize = 100;

function Results({ filters }: { filters: Filters }) {
  const range = statusRanges[filters.status] ?? statusRanges.all!;
  const { requestId, service, status, path, organizationId } = filters;
  const pages = usePageTokens(JSON.stringify([requestId, service, status, path, organizationId]));
  const q = useQuery({
    queryKey: ["debug", "requests", requestId, service, status, path, organizationId, pages.token],
    queryFn: async () =>
      (
        await api.debug.searchRequests({
          requestId,
          service,
          pathContains: path,
          organizationId,
          minStatus: range.min,
          maxStatus: range.max,
          beforeId: pages.token ? BigInt(pages.token) : BigInt(0),
          pageSize,
        })
      ).requests,
    placeholderData: keepPreviousData,
  });
  // The API pages by the last ID seen; a full page means there may be older ones.
  const nextToken = q.data?.length === pageSize ? q.data[pageSize - 1]!.id.toString() : undefined;
  return (
    <Section id="requests" title="Requests">
      {q.isError ? (
        <LoadError what="logs" onRetry={() => void q.refetch()} retrying={q.isFetching} />
      ) : q.isPending ? (
        <Loading label="Searching logs…" shape="rows" />
      ) : q.data.length === 0 ? (
        <EmptyState title="No requests match." />
      ) : (
        <div aria-busy={q.isFetching}>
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
            {q.data.map((r) => (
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
          <Pager page={pages.page} nextToken={nextToken} onPrevious={pages.previous} onNext={pages.next} busy={q.isFetching} />
        </div>
      )}
    </Section>
  );
}
