"use client";

import { Platform } from "@patchpilot/api/customer";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { api } from "../../../../api";
import { formatTimestamp } from "../../../../dates";
import { routes } from "../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel, updateCreateCommand } from "../../app-rules";
import { getApp, orgKeys } from "../../queries";
import { usePagedList } from "../../use-paged-list";
import { CliCommand } from "./cli-command";
import { DataTable, Td, Th, Tr } from "./data-table";
import { updateLabel, UpdateStatusBadge } from "./update-status";

/** Updates, newest first. The CLI uploads, drafts and signs them; this view only reads. */
export function UpdateList({ orgId, appId }: { orgId: string; appId: string }) {
  const { search, setSearch, query, pages, list: updates } = usePagedList(orgKeys.updates(orgId, appId), async (req) => {
    const d = await api.apps.listUpdates({ organizationId: orgId, appId, ...req });
    return { items: d.updates, next: d.nextPageToken };
  });
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  useEndSessionOnUnauthenticated(updates.error);

  let body;
  if (updates.isPending) {
    body = (
      <Loading label="Loading updates…" shape="rows" />
    );
  } else if (updates.isError) {
    body = <LoadError what="the updates" onRetry={() => void updates.refetch()} retrying={updates.isFetching} />;
  } else if (updates.data.items.length === 0 && query) {
    body = <EmptyState title="Nothing matches.">Try an update number, or a status like “signed” or “draft”.</EmptyState>;
  } else if (updates.data.items.length === 0) {
    body = (
      <EmptyState title="No updates yet.">
        <p>Build the Hermes bundle, upload it with its assets, then sign the draft with your content key. The key never leaves your machine.</p>
        <div className="mt-4 text-left">
          <CliCommand command={(app.data?.platforms ?? []).map((p) => updateCreateCommand(p.platform)).join("\n") || updateCreateCommand(Platform.ANDROID)} />
        </div>
      </EmptyState>
    );
  } else {
    body = (
      <div aria-busy={updates.isFetching}>
        <DataTable
          head={
            <>
              <Th>Update</Th>
              <Th>Platform</Th>
              <Th>Status</Th>
              <Th className="text-right">Files</Th>
              <Th>Drafted</Th>
            </>
          }
        >
          {updates.data.items.map((u) => {
            const when = formatTimestamp(u.createTime);
            return (
              <Tr key={u.id}>
                <Td>
                  <Link href={routes.update(orgId, appId, u.id)} className="font-medium underline-offset-4 hover:underline">
                    {updateLabel(u.number)}
                  </Link>
                </Td>
                <Td>{platformLabel(u.platform)}</Td>
                <Td>
                  <UpdateStatusBadge status={u.status} />
                </Td>
                <Td className="text-right font-mono text-[13px]">{u.artifactCount}</Td>
                <Td className="text-muted-foreground">
                  {when ? <time dateTime={when.iso}>{when.text}</time> : null}
                  {u.createdByToken ? " · CLI" : null}
                </Td>
              </Tr>
            );
          })}
        </DataTable>
        <Pager page={pages.page} nextToken={updates.data.next} onPrevious={pages.previous} onNext={pages.next} busy={updates.isFetching} />
      </div>
    );
  }

  return (
    <section id="updates" aria-label="Updates" className="space-y-3">
      <div className="flex justify-end">
        <SearchField label="Search updates" value={search} onChange={setSearch} />
      </div>
      {body}
    </section>
  );
}
