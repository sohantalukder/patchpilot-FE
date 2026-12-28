"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { SelectField } from "@patchpilot/ui/select-field";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { api } from "./api";
import { contactRequestsKey, contactStateFilters, contactStateLabel, contactStateVariant, contactTopicLabel } from "./contact-rules";
import { formatDateTime } from "./finance-dates";
import { FinanceTable, Td, Th, Tr } from "./finance-table";
import { useMe } from "./session";
import { canUseSupport } from "./support-rules";
import { pageSize, useSearchPages } from "./use-search-pages";

/** The contact form inbox (ADR-0033): messages from people without an account, after they confirmed their email. Support staff only. */
export function ContactPage() {
  const roles = useMe()?.roles ?? [];
  return (
    <div className="space-y-10">
      <PageHeader
        title="Contact requests"
        description="Messages from the public contact form. You only see a message once the sender has confirmed their email address. Replies go to them by email."
      />
      {canUseSupport(roles) ? <Inbox /> : <EmptyState title="Support staff only.">Ask a staff admin for the support role if your work needs it.</EmptyState>}
    </div>
  );
}

function Inbox() {
  const [state, setState] = useState("all");
  const { search, setSearch, query, pages } = useSearchPages([state]);
  const list = useQuery({
    queryKey: [...contactRequestsKey(state), query, pages.token],
    queryFn: () => api.contact.listContactRequests({ state: state === "all" ? "" : state, pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
  });
  return (
    <Section
      id="inbox"
      title="Inbox"
      action={
        <>
          <SelectField label="State" hideLabel value={state} onValueChange={setState} options={contactStateFilters} triggerClassName="h-8 w-40 text-[13px]" />
          <SearchField label="Search by email or name" value={search} onChange={setSearch} />
        </>
      }
    >
      {list.isError ? (
        <LoadError what="contact requests" onRetry={() => void list.refetch()} retrying={list.isFetching} />
      ) : list.isPending ? (
        <Loading label="Loading contact requests…" shape="rows" />
      ) : list.data.requests.length === 0 ? (
        query ? <EmptyState title="Nothing matches.">Try part of an email address or a name.</EmptyState> : <EmptyState title="No contact requests." />
      ) : (
        <div aria-busy={list.isFetching}>
          <FinanceTable
            head={
              <>
                <Th>From</Th>
                <Th>Topic</Th>
                <Th>State</Th>
                <Th>Sent</Th>
              </>
            }
          >
            {list.data.requests.map((c) => (
              <Tr key={c.id}>
                <Td>
                  <Link href={`/contact/${encodeURIComponent(c.id)}`} className={`hover:underline ${c.read ? "" : "font-semibold"}`}>
                    {c.name} <span className="text-muted-foreground">{c.email}</span>
                  </Link>
                  {c.read ? null : <span className="sr-only"> (unread)</span>}
                </Td>
                <Td>{contactTopicLabel[c.topic] ?? c.topic}</Td>
                <Td>
                  <Badge variant={contactStateVariant(c.state)}>{contactStateLabel[c.state] ?? c.state}</Badge>
                </Td>
                <Td className="whitespace-nowrap">{formatDateTime(c.createTime)}</Td>
              </Tr>
            ))}
          </FinanceTable>
          <Pager page={pages.page} nextToken={list.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={list.isFetching} />
        </div>
      )}
    </Section>
  );
}
