"use client";

import { StaffRole, type FailedJob } from "@patchpilot/api/admin";
import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "./api";
import { formatDateTime } from "./finance-dates";
import { FinanceTable, Td, Th } from "./finance-table";
import { useMe } from "./session";
import { pageSize, useSearchPages } from "./use-search-pages";

const jobsKey = ["jobs", "failed"] as const;

/** Staff who see failed jobs; the API decides, this only picks what to show. */
export function canReadJobs(roles: StaffRole[]): boolean {
  return roles.includes(StaffRole.OPERATIONS) || roles.includes(StaffRole.SECURITY) || roles.includes(StaffRole.STAFF_ADMIN);
}

/** Failed background jobs (P9.4). Operations retry the kinds that are safe to run again; arguments are never shown. */
export function JobsPage() {
  const roles = useMe()?.roles ?? [];
  return (
    <div className="space-y-10">
      <PageHeader title="Jobs" description="Background jobs that failed, are waiting to retry, or were cancelled. Retrying runs one again now; only kinds that are safe to repeat can be retried." />
      {canReadJobs(roles) ? <Jobs canRetry={roles.includes(StaffRole.OPERATIONS)} /> : <EmptyState title="Operations, security and staff admins only." />}
    </div>
  );
}

function Jobs({ canRetry }: { canRetry: boolean }) {
  const { search, setSearch, query, pages } = useSearchPages();
  const jobs = useQuery({
    queryKey: [...jobsKey, query, pages.token],
    queryFn: () => api.jobs.listFailedJobs({ pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  return (
    <Section id="failed" title="Failed jobs" description="Newest first." action={<SearchField label="Search by kind or error" value={search} onChange={setSearch} />}>
      <div>
        {jobs.isError ? (
          <LoadError what="jobs" onRetry={() => void jobs.refetch()} retrying={jobs.isFetching} />
        ) : jobs.isPending ? (
          <Loading label="Loading jobs…" shape="rows" />
        ) : jobs.data.jobs.length === 0 ? (
          query ? <EmptyState title="Nothing matches.">Try part of a job kind or an error message.</EmptyState> : <EmptyState title="No failed jobs." />
        ) : (
          <div aria-busy={jobs.isFetching}>
            <FinanceTable
              minWidth="52rem"
              head={
                <>
                  <Th>Queued</Th>
                  <Th>Kind</Th>
                  <Th>State</Th>
                  <Th>Last error</Th>
                  <Th>
                    <span className="sr-only">Retry</span>
                  </Th>
                </>
              }
            >
              {jobs.data.jobs.map((j) => (
                <JobRow key={j.id.toString()} job={j} canRetry={canRetry} />
              ))}
            </FinanceTable>
            <Pager page={pages.page} nextToken={jobs.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={jobs.isFetching} />
          </div>
        )}
      </div>
    </Section>
  );
}

function JobRow({ job: j, canRetry }: { job: FailedJob; canRetry: boolean }) {
  const client = useQueryClient();
  const retry = useMutation({ mutationFn: () => api.jobs.retryJob({ id: j.id }), onSuccess: () => void client.invalidateQueries({ queryKey: jobsKey }) });
  return (
    <tr className="border-b align-top last:border-0">
      <Td className="whitespace-nowrap">{formatDateTime(j.createTime)}</Td>
      <Td className="font-mono text-[13px]">{j.kind}</Td>
      <Td>
        <Badge variant={j.state === "retryable" ? "warning" : "secondary"}>{j.state}</Badge>
        <div className="mt-1 text-xs text-muted-foreground">
          {j.attempt} of {j.maxAttempts} attempts
        </div>
      </Td>
      <Td className="max-w-md text-sm break-words">{j.lastError || "—"}</Td>
      <Td className="text-right">
        {canRetry && j.state !== "retryable" ? (
          <>
            <button type="button" className={buttonClass.secondary} disabled={retry.isPending} onClick={() => retry.mutate()}>
              {retry.isPending ? "Retrying…" : "Retry"}
            </button>
            {retry.isError ? (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {rpcCode(retry.error) === "not_found" ? "This kind can't be retried, or it already is." : "That didn't work. Try again."}
              </p>
            ) : null}
          </>
        ) : null}
      </Td>
    </tr>
  );
}
