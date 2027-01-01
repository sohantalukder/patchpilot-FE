"use client";

import type { DataRevision } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { Pager } from "@patchpilot/ui/pager";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { api } from "../../../../../api";
import { formatTimestamp } from "../../../../../dates";
import { routes } from "../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { platformLabel } from "../../../app-rules";
import { getDataRevision, orgKeys } from "../../../queries";
import { usePagedList } from "../../../use-paged-list";
import { CliCommand } from "../cli-command";
import { deployCommand, isDraft, revisionLabel, signCommand } from "./data-rules";
import { RevisionScreens } from "./screen-preview";
import { schemaLabel } from "./schema-rules";

/** Revisions, newest first: drafts wait for a signature from the CLI, signed ones can be deployed. */
export function RevisionList({ orgId, appId, search }: { orgId: string; appId: string; search: string }) {
  const { query, pages, list: revisions } = usePagedList(
    orgKeys.dataRevisions(orgId, appId),
    async (req) => {
      const d = await api.data.listRevisions({ organizationId: orgId, appId, ...req });
      return { items: d.revisions, next: d.nextPageToken };
    },
    undefined,
    search,
  );
  useEndSessionOnUnauthenticated(revisions.error);

  let body;
  if (revisions.isPending) body = <Loading label="Loading revisions…" shape="rows" />;
  else if (revisions.isError) body = <LoadError what="the revisions" onRetry={() => void revisions.refetch()} retrying={revisions.isFetching} />;
  else if (revisions.data.items.length === 0 && query) body = <EmptyState title="Nothing matches.">Try a revision number, a schema name, or “draft” or “signed”.</EmptyState>;
  else if (revisions.data.items.length === 0)
    body = (
      <EmptyState title="No revisions yet.">
        A revision is one snapshot of config values, flags and resources for a schema and platform. It reaches devices once you sign and deploy it.
      </EmptyState>
    );
  else
    body = (
      <div aria-busy={revisions.isFetching}>
        <ol aria-label="Revisions" className="divide-y overflow-hidden rounded-xl border bg-card shadow-xs">
          {revisions.data.items.map((r, i) => (
            <RevisionRow key={r.number} orgId={orgId} appId={appId} revision={r} open={i === 0 && pages.page === 1 && !query} />
          ))}
        </ol>
        <Pager page={pages.page} nextToken={revisions.data.next} onPrevious={pages.previous} onNext={pages.next} busy={revisions.isFetching} />
      </div>
    );
  return (
    <div>{body}</div>
  );
}

function RevisionRow({ orgId, appId, revision: r, open }: { orgId: string; appId: string; revision: DataRevision; open: boolean }) {
  const created = formatTimestamp(r.createTime);
  const signed = formatTimestamp(r.signTime);
  const draft = isDraft(r);
  const [shown, setShown] = useState(open);
  return (
    <li>
      <details open={open} className="group" onToggle={(e) => setShown(e.currentTarget.open)}>
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-muted/40 [&::-webkit-details-marker]:hidden">
          <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90 motion-reduce:transition-none" />
          <span className="font-medium">{revisionLabel(r.number)}</span>
          <span className="font-mono text-[13px] text-muted-foreground">
            {schemaLabel(r.schema)} · {platformLabel(r.platform)}
          </span>
          <Badge variant={draft ? "warning" : "success"}>{draft ? "Waiting for signature" : "Signed"}</Badge>
          {created ? (
            <span className="text-sm text-muted-foreground sm:ml-auto">
              <time dateTime={created.iso}>{created.text}</time>
              {r.createdByToken ? " · CLI" : null}
            </span>
          ) : null}
        </summary>
        <div className="space-y-3 px-4 pb-4 sm:pl-11">
          {draft ? (
            <>
              <p className="max-w-[70ch] text-sm text-muted-foreground">
                Sign it where your content key lives. The CLI checks the revision before it signs; PatchPilot never sees the key.
              </p>
              <CliCommand command={signCommand(r.number)} />
            </>
          ) : (
            <>
              <p className="max-w-[70ch] text-sm text-muted-foreground">
                Signed{signed ? <> <time dateTime={signed.iso}>{signed.text}</time></> : null}
                {r.signerKeyIds.length ? ` by ${r.signerKeyIds.length === 1 ? "1 content key" : `${r.signerKeyIds.length} content keys`}` : null}. Ask for a deployment, then sign each
                rollout step with your deployment key. Data deployments show on{" "}
                <Link href={routes.appDeployments(orgId, appId)} className="font-medium text-foreground underline underline-offset-2">
                  Deployments
                </Link>
                .
              </p>
              <CliCommand command={deployCommand(r)} />
            </>
          )}
          {shown ? <Screens orgId={orgId} appId={appId} number={r.number} /> : null}
        </div>
      </details>
    </li>
  );
}

/** The revision's signed UI screens, loaded when its row is open. Nothing shows while loading or when it has none. */
function Screens({ orgId, appId, number }: { orgId: string; appId: string; number: number }) {
  const rev = useQuery({ queryKey: orgKeys.dataRevision(orgId, appId, number), queryFn: () => getDataRevision(orgId, appId, number) });
  if (rev.isError) return <p className="text-sm text-destructive">This revision&apos;s screens couldn&apos;t be loaded.</p>;
  return <RevisionScreens screens={rev.data?.screens ?? []} />;
}
