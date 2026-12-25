"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { api } from "./api";
import { prettyBody } from "./debug-rules";
import { formatDateTime } from "./finance-dates";

function Block({ text, empty }: { text: string; empty: string }) {
  return text ? (
    <pre className="max-h-[32rem] overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-xs leading-5 break-words whitespace-pre-wrap">{text}</pre>
  ) : (
    <p className="text-sm text-muted-foreground">{empty}</p>
  );
}

/** One request in full: headers, bodies, the log lines it wrote and any crash (ADR-0022). Audited. */
export function LogDetail({ id }: { id: string }) {
  const q = useQuery({ queryKey: ["debug", "request", id], queryFn: () => api.debug.getRequest({ id: BigInt(id) }), retry: false });
  const back = (
    <Link href="/logs" className={buttonClass.secondary}>
      Back to logs
    </Link>
  );
  if (q.isPending) return <Loading label="Loading the request…" shape="rows" />;
  if (q.isError)
    return rpcCode(q.error) === "not_found" ? <EmptyState title="That request isn't in the logs, or it's older than 14 days.">{back}</EmptyState> : <LoadError what="the request" onRetry={() => void q.refetch()} retrying={q.isFetching} />;
  const d = q.data;
  const r = d.request!;
  return (
    <div className="space-y-10">
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3 font-mono text-lg">
            {r.method} {r.path} <Badge variant={r.status >= 500 ? "warning" : "secondary"}>{r.status}</Badge>
          </span>
        }
        description={`${r.service} · ${formatDateTime(r.occurTime)} · ${r.durationMs} ms · request ${r.requestId}${r.organizationId ? ` · organization ${r.organizationId}` : ""}${r.actorType ? ` · by ${r.actorType} ${d.actorId}` : ""}`}
      />
      <Section id="request" title="Request" description={`${d.requestBytes} bytes${d.query ? ` · query ${d.query}` : ""}${d.truncated ? " · bodies over 64 KiB were cut" : ""}`}>
        <div className="space-y-3">
          <Block text={prettyBody(d.requestHeaders)} empty="No headers kept." />
          <Block text={prettyBody(d.requestBody)} empty="No body, or bodies aren't kept for this service." />
        </div>
      </Section>
      <Section id="response" title="Response" description={`${d.responseBytes} bytes`}>
        <Block text={prettyBody(d.responseBody)} empty="No body, or bodies aren't kept for this service." />
      </Section>
      <Section id="logs" title="Log lines" description="Everything the service logged while handling this request.">
        {d.logs.length === 0 ? (
          <EmptyState title="No log lines." />
        ) : (
          <ol className="space-y-2">
            {d.logs.map((l, i) => (
              <li key={i} className="rounded-md border p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={l.level === "ERROR" ? "warning" : "secondary"}>{l.level}</Badge>
                  <span className="font-medium">{l.message}</span>
                  <span className="text-xs text-muted-foreground">{formatDateTime(l.occurTime)}</span>
                </div>
                {l.attrs && l.attrs !== "{}" ? <pre className="mt-2 overflow-auto font-mono text-xs whitespace-pre-wrap">{prettyBody(l.attrs)}</pre> : null}
              </li>
            ))}
          </ol>
        )}
      </Section>
      <Section id="crashes" title="Crashes">
        {d.crashes.length === 0 ? (
          <EmptyState title="Nothing crashed during this request." />
        ) : (
          <div className="space-y-3">
            {d.crashes.map((c) => (
              <div key={c.id.toString()} className="space-y-2">
                <p className="text-sm font-medium">
                  {c.service} ({c.source}): {c.message}
                </p>
                <Block text={c.stack} empty="No stack." />
              </div>
            ))}
          </div>
        )}
      </Section>
      {back}
    </div>
  );
}
