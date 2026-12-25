"use client";

import type { CrashGroup } from "@patchpilot/api/admin";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, PageHeader, Section } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { api } from "./api";
import { canReadDebug } from "./debug-rules";
import { formatDateTime } from "./finance-dates";
import { useMe } from "./session";

/** Crashes from the APIs, the worker and the web apps, grouped (ADR-0022). Audited. */
export function CrashesPage() {
  const roles = useMe()?.roles ?? [];
  return (
    <div className="space-y-10">
      <PageHeader title="Crashes" description="Panics in the APIs and worker, and errors in the web apps, grouped by where they happen. Kept 90 days." />
      {canReadDebug(roles) ? <Groups /> : <EmptyState title="Security and operations staff only." />}
    </div>
  );
}

function Groups() {
  const groups = useQuery({ queryKey: ["debug", "crash-groups"], queryFn: async () => (await api.debug.listCrashGroups({ days: 7 })).groups });
  return (
    <Section id="groups" title="Last 7 days">
      {groups.isError ? (
        <LoadError what="crashes" onRetry={() => void groups.refetch()} retrying={groups.isFetching} />
      ) : groups.isPending ? (
        <Loading label="Loading crashes…" shape="rows" />
      ) : groups.data.length === 0 ? (
        <EmptyState title="No crashes in the last 7 days." />
      ) : (
        <ul className="divide-y rounded-md border">
          {groups.data.map((g) => (
            <GroupRow key={g.fingerprint} group={g} />
          ))}
        </ul>
      )}
    </Section>
  );
}

function GroupRow({ group: g }: { group: CrashGroup }) {
  const [open, setOpen] = useState(false);
  const crashes = useQuery({ queryKey: ["debug", "crashes", g.fingerprint], queryFn: async () => (await api.debug.listCrashes({ fingerprint: g.fingerprint })).crashes, enabled: open });
  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium break-words">{g.message}</p>
          <p className="text-xs text-muted-foreground">
            {g.service} · {g.source} · last {formatDateTime(g.lastSeen)} · first {formatDateTime(g.firstSeen)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="warning">{g.occurrences.toString()}×</Badge>
          <button type="button" className={buttonClass.secondary} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Hide" : "Show stacks"}
          </button>
        </div>
      </div>
      {open ? (
        crashes.isPending ? (
          <Loading label="Loading stacks…" shape="rows" />
        ) : crashes.isError ? (
          <LoadError what="stacks" onRetry={() => void crashes.refetch()} retrying={crashes.isFetching} />
        ) : (
          <ol className="space-y-3">
            {crashes.data.map((c) => (
              <li key={c.id.toString()} className="space-y-1">
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(c.occurTime)}
                  {c.url ? ` · ${c.url}` : ""}
                  {c.release ? ` · ${c.release}` : ""}
                  {c.requestId ? (
                    <>
                      {" · "}
                      <Link href={`/logs?request=${c.requestId}`} className="underline underline-offset-4">
                        request {c.requestId}
                      </Link>
                    </>
                  ) : null}
                </p>
                <pre className="max-h-80 overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-xs leading-5 whitespace-pre-wrap">{c.stack || "No stack."}</pre>
              </li>
            ))}
          </ol>
        )
      ) : null}
    </li>
  );
}
