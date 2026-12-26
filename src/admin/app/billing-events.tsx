"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, Section } from "@patchpilot/ui/page";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "./api";
import { formatDate } from "./finance-dates";
import { FinanceTable, Td, Th, Tr } from "./finance-table";
import { pageSize, useSearchPages } from "./use-search-pages";

const failedKey = ["finance", "events", "failed"] as const;

/** Webhook events the worker couldn't apply, with why; retrying sends one back to the worker's queue. */
export function BillingEvents({ canRetry }: { canRetry: boolean }) {
  const client = useQueryClient();
  const { search, setSearch, query, pages } = useSearchPages();
  const q = useQuery({
    queryKey: [...failedKey, query, pages.token],
    queryFn: () => api.finance.listBillingEvents({ status: "failed", pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  const retry = useMutation({
    mutationFn: (eventId: string) => api.finance.retryBillingEvent({ eventId }),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["finance"] }),
  });
  return (
    <Section id="events" title="Failed webhook events" description="Verified Paddle events that couldn't be applied. Payloads are never shown here." action={<SearchField label="Search by type, event ID or error" value={search} onChange={setSearch} />}>
      <div>
        {q.isError ? (
          <LoadError what="events" onRetry={() => void q.refetch()} retrying={q.isFetching} />
        ) : q.isPending ? (
          <Loading label="Loading events…" shape="rows" />
        ) : q.data.events.length === 0 ? (
          query ? <EmptyState title="Nothing matches.">Try part of an event type, ID or error.</EmptyState> : <EmptyState title="Nothing failed." />
        ) : (
          <div aria-busy={q.isFetching}>
            <FinanceTable
              head={
                <>
                  <Th>Event</Th>
                  <Th>Received</Th>
                  <Th>Why</Th>
                  <Th className="text-right">Attempts</Th>
                  <Th>
                    <span className="sr-only">Retry</span>
                  </Th>
                </>
              }
            >
              {q.data.events.map((e) => (
                <Tr key={e.id}>
                  <Td>
                    <span className="block">{e.type}</span>
                    <span className="block font-mono text-xs text-muted-foreground">{e.id}</span>
                  </Td>
                  <Td>{formatDate(e.receiveTime)}</Td>
                  <Td className="max-w-[28rem] whitespace-normal text-sm">{e.error}</Td>
                  <Td className="text-right">{e.attempts}</Td>
                  <Td className="text-right">
                    {canRetry ? (
                      <button type="button" className={buttonClass.secondary} disabled={retry.isPending} onClick={() => retry.mutate(e.id)} aria-label={`Retry ${e.type} ${e.id}`}>
                        Retry
                      </button>
                    ) : null}
                  </Td>
                </Tr>
              ))}
            </FinanceTable>
            <Pager page={pages.page} nextToken={q.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={q.isFetching} />
          </div>
        )}
      </div>
      {retry.isError ? <p role="alert" className="mt-2 text-sm text-destructive">That event couldn&apos;t be sent back. Refresh and try again.</p> : null}
      {retry.isSuccess ? <p role="status" className="mt-2 text-sm text-muted-foreground">Sent back. The worker picks it up within a minute.</p> : null}
    </Section>
  );
}
