"use client";

import type { WebhookDelivery } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Badge } from "@patchpilot/ui/components/badge";
import { LoadError } from "@patchpilot/ui/load-error";
import { useDebouncedValue } from "@patchpilot/ui/hooks/use-debounced-value";
import { Pager, usePageTokens } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { formatDateTime } from "../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../session";
import { orgKeys } from "../queries";
import { deliveryStatus, eventLabel } from "./webhook-rules";

/** Deliveries per page, kept short inside the endpoint card; the API allows up to 200. */
const pageSize = 25;

/** An endpoint's deliveries, newest first, a page at a time and searchable, refreshed while any is still on its way. */
export function WebhookDeliveries({ orgId, webhookId }: { orgId: string; webhookId: string }) {
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim());
  const pages = usePageTokens(JSON.stringify([query]));
  const deliveries = useQuery({
    queryKey: [...orgKeys.webhookDeliveries(orgId, webhookId), query, pages.token],
    queryFn: () => api.webhooks.listWebhookDeliveries({ organizationId: orgId, webhookId, pageSize, pageToken: pages.token, search: query }),
    placeholderData: keepPreviousData,
    refetchInterval: (q) => (q.state.data?.deliveries.some((d) => d.state === "sending" || (d.state === "pending" && d.attempts === 0)) ? 5000 : false),
  });
  useEndSessionOnUnauthenticated(deliveries.error);
  return (
    <details className="mt-4 border-t pt-3">
      <summary className="cursor-pointer text-sm font-medium">Recent deliveries</summary>
      <div className="mt-3 space-y-2">
        <div className="flex justify-end">
          <SearchField label="Search deliveries" value={search} onChange={setSearch} />
        </div>
        {deliveries.isPending ? (
          <p className="text-sm text-muted-foreground">Loading deliveries…</p>
        ) : deliveries.isError ? (
          <LoadError what="the deliveries" onRetry={() => void deliveries.refetch()} retrying={deliveries.isFetching} />
        ) : deliveries.data.deliveries.length === 0 ? (
          <p className="text-sm text-muted-foreground">{query ? "Nothing matches." : "Nothing sent yet. Send a test event to try the endpoint."}</p>
        ) : (
          <div aria-busy={deliveries.isFetching}>
            <ul aria-label="Recent deliveries" className="divide-y">
              {deliveries.data.deliveries.map((d) => (
                <Delivery key={d.id} orgId={orgId} webhookId={webhookId} delivery={d} />
              ))}
            </ul>
            <Pager page={pages.page} nextToken={deliveries.data.nextPageToken} onPrevious={pages.previous} onNext={pages.next} busy={deliveries.isFetching} />
          </div>
        )}
      </div>
    </details>
  );
}

function Delivery({ orgId, webhookId, delivery: d }: { orgId: string; webhookId: string; delivery: WebhookDelivery }) {
  const client = useQueryClient();
  const redeliver = useMutation({
    mutationFn: () => api.webhooks.redeliverWebhook({ organizationId: orgId, deliveryId: d.id }),
    onSuccess: () => client.invalidateQueries({ queryKey: orgKeys.webhookDeliveries(orgId, webhookId) }),
  });
  useEndSessionOnUnauthenticated(redeliver.error);
  const { label, tone } = deliveryStatus(d.state, d.attempts);
  const at = formatDateTime(d.lastAttemptTime ?? d.createTime);
  const next = formatDateTime(d.nextAttemptTime);
  const finished = d.state === "succeeded" || d.state === "failed";
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-2.5 text-sm">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <Badge variant={tone}>{label}</Badge>
          <span className="font-medium">{eventLabel(d.eventType)}</span>
          {at ? (
            <time dateTime={at.iso} className="text-muted-foreground">
              {at.text}
            </time>
          ) : null}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {d.statusCode ? `HTTP ${d.statusCode}` : "No answer"}
          {d.attempts ? ` · ${d.durationMs} ms · attempt ${d.attempts} of 8` : ""}
          {next && d.attempts ? (
            <>
              {" · next try "}
              <time dateTime={next.iso}>{next.text}</time>
            </>
          ) : null}
        </p>
        {d.error ? <p className="mt-1 break-words text-xs text-destructive">{d.error}</p> : null}
        {d.responseSnippet ? <pre className="mt-1 max-h-24 overflow-auto whitespace-pre-wrap break-all rounded bg-muted px-2 py-1 font-mono text-xs">{d.responseSnippet}</pre> : null}
        {redeliver.isError ? (
          <p role="alert" className="mt-1 text-xs text-destructive">
            {actionErrorMessage(redeliver.error)}
          </p>
        ) : null}
      </div>
      {finished ? (
        <button type="button" className={buttonClass.secondary} disabled={redeliver.isPending} onClick={() => redeliver.mutate()}>
          {redeliver.isPending ? "Queuing…" : "Redeliver"}
        </button>
      ) : null}
    </li>
  );
}
