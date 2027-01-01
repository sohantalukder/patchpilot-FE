"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { EmptyState, Loading, PageHeader } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { api } from "../../../../../../../api";
import { formatDateTime } from "../../../../../../../dates";
import { routes } from "../../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../../session";
import { orgKeys } from "../../../../../queries";
import { DeviceText } from "../../device-text";
import { platformName } from "../../issue-rules";
import { LogRows } from "../../log-rows";
import { MonitoringLoadState } from "../../monitoring-load-state";
import { StabilityNav } from "../../stability-nav";
import { durationText, msOf, spanTree, TraceWaterfall, traceLengthMs } from "../../trace-waterfall";

/**
 * One trace (ADR-0045): its facts, the waterfall of its spans with the errors marked, and for the chosen span its
 * details, the errors that happened in it (linked to their issues) and its log lines. The failed span, else the root,
 * is chosen first.
 */
export function TracePage({ orgId, appId, traceId }: { orgId: string; appId: string; traceId: string }) {
  const trace = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "trace", traceId],
    queryFn: () => api.monitoring.getTrace({ organizationId: orgId, appId, traceId }),
  });
  useEndSessionOnUnauthenticated(trace.error);
  const [picked, setPicked] = useState<string>();
  const header = <PageHeader title="Trace" description="A screen and the taps and HTTP calls that followed it, as one device sent them." actions={<StabilityNav orgId={orgId} appId={appId} current="issues" />} />;

  if (trace.isPending) {
    return (
      <div className="space-y-6">
        {header}
        <Loading label="Loading the trace…" />
      </div>
    );
  }
  if (trace.isError) {
    return (
      <div className="space-y-6">
        {header}
        <MonitoringLoadState error={trace.error} what="the trace" missing="Trace not found." onRetry={() => void trace.refetch()} retrying={trace.isFetching} />
      </div>
    );
  }
  const { spans, errors, logs, truncated } = trace.data;
  if (spans.length === 0 && errors.length === 0 && logs.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        <EmptyState title="Nothing in this trace.">It may not have been sampled, or its records are past the app&apos;s retention.</EmptyState>
      </div>
    );
  }
  const ordered = spanTree(spans);
  const chosen = spans.find((s) => s.spanId === picked) ?? ordered.find(({ span }) => span.status !== "ok")?.span ?? ordered[0]?.span;
  const root = ordered[0]?.span;
  const started = root ? formatDateTime(root.time) : undefined;
  const facts: [string, string][] = root
    ? [
        ["Screen", ordered.find(({ span }) => span.op === "ui.load")?.span.description ?? root.screen ?? ""],
        ["Release", `${root.appVersion} (${root.appBuild})`],
        ["Device", [root.device.model, root.platform ? `${platformName(root.platform)}${root.device.osVersion ? ` ${root.device.osVersion}` : ""}` : ""].filter(Boolean).join(" · ")],
        ["Started", started?.text ?? ""],
        ["Duration", durationText(traceLengthMs(spans))],
        ["Spans", `${spans.length}${truncated ? "+" : ""}`],
        ["Errors", String(errors.length)],
      ]
    : [["Errors", String(errors.length)]];
  const inSpan = <T extends { spanId: string }>(list: T[]) => (chosen ? list.filter((x) => x.spanId === chosen.spanId) : []);
  const parent = chosen?.parentSpanId ? spans.find((s) => s.spanId === chosen.parentSpanId) : undefined;
  const offset = chosen && root ? msOf(chosen) - msOf(root) : 0;

  return (
    <div className="space-y-6">
      {header}
      <p className="-mt-3 font-mono text-sm break-all text-muted-foreground">{traceId}</p>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-x-6 gap-y-3 rounded-md border bg-card px-4 py-3">
        {facts.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="mt-0.5 font-mono text-[13px] break-words">{v || "—"}</dd>
          </div>
        ))}
      </dl>
      {truncated ? <p className="text-sm text-muted-foreground">This trace has more than 1,000 spans; the first 1,000 are shown.</p> : null}
      <div className="flex flex-wrap items-start gap-4">
        <section aria-label="Waterfall" className="min-w-0 flex-[999_1_36rem] overflow-hidden rounded-md border bg-card">
          {spans.length ? (
            <TraceWaterfall spans={spans} errors={errors} selected={chosen?.spanId} onSelect={setPicked} />
          ) : (
            <p className="px-4 py-3 text-sm text-muted-foreground">This trace wasn&apos;t sampled, so its spans weren&apos;t kept.</p>
          )}
        </section>
        {chosen ? (
          <aside aria-label="Span details" className="min-w-0 flex-[1_1_20rem] space-y-4 rounded-md border bg-card p-4">
            <div>
              <h2 className="text-base font-semibold">
                <DeviceText>{chosen.description}</DeviceText>
              </h2>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge variant="neutral">{chosen.op}</Badge>
                <Badge variant={chosen.status === "ok" ? "success" : "danger"}>{chosen.status.replace("_", " ")}</Badge>
              </div>
            </div>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
              {[
                ["Duration", durationText(Number(chosen.durationMs))],
                ["Starts at", `+${durationText(offset)}`],
                ["Span ID", chosen.spanId],
                ...(parent ? [["Parent", parent.description]] : []),
                ...Object.entries(chosen.data).sort(([a], [b]) => a.localeCompare(b)),
              ].map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-mono text-[13px] break-all">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t pt-3">
              <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">Errors in this span</h3>
              {inSpan(errors).length ? (
                <ul className="space-y-1 text-sm">
                  {inSpan(errors).map((e) => (
                    <li key={e.id}>
                      <Link href={routes.appIssue(orgId, appId, e.issueNumber)} className="font-semibold underline-offset-4 hover:underline">
                        <DeviceText>{e.type}</DeviceText> <span className="font-mono font-normal text-muted-foreground">#{e.issueNumber}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">None.</p>
              )}
            </div>
            <div className="border-t pt-3">
              <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">Logs in this span</h3>
              {inSpan(logs).length ? (
                <div className="-mx-4">
                  <LogRows orgId={orgId} appId={appId} logs={inSpan(logs)} label="Logs in this span" compact />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">None.</p>
              )}
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
