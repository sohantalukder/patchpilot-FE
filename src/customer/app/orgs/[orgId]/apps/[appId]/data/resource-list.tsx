"use client";

import type { DataResource } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Badge } from "@patchpilot/ui/components/badge";
import { FilePicker, formatBytes } from "@patchpilot/ui/file-picker";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { useState } from "react";

import { api } from "../../../../../api";
import { formatTimestamp } from "../../../../../dates";
import { listStyle } from "../../../../../list-styles";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { orgKeys } from "../../../queries";
import { useFileQueue } from "../../../support/file-queue";
import { usePagedList } from "../../../use-paged-list";
import { DataTable, Td, Th, Tr } from "../data-table";
import { shortId } from "../update-status";
import { resourceState } from "./data-rules";
import { checkResourcePick, resourceAccept, resourceHint, uploadResources } from "./resource-upload";

const checking = (r: DataResource) => r.status === "awaiting_upload" || r.status === "verifying";

/** The Resources tab: upload files (owners, admins, developers) and every resource with its type, size and state. */
export function ResourceList({ orgId, appId, canWrite }: { orgId: string; appId: string; canWrite: boolean }) {
  const client = useQueryClient();
  const queue = useFileQueue(checkResourcePick);
  const [busy, setBusy] = useState(false);
  const { search, setSearch, query, pages, list: resources } = usePagedList(
    orgKeys.dataResources(orgId, appId),
    async (req) => {
      const d = await api.data.listResources({ organizationId: orgId, appId, ...req });
      return { items: d.resources, next: d.nextPageToken };
    },
    // The worker checks new files in the background; poll only while one is being checked.
    (page) => (page?.items.some((r) => r.status === "verifying") ? 2000 : false),
  );
  useEndSessionOnUnauthenticated(resources.error);

  const queued = queue.files.filter((f) => f.state === "queued");
  async function upload() {
    setBusy(true);
    await uploadResources(orgId, appId, queued, queue.report);
    setBusy(false);
    void client.invalidateQueries({ queryKey: orgKeys.dataResources(orgId, appId) });
  }

  let list;
  if (resources.isPending) list = <Loading label="Loading resources…" shape="rows" />;
  else if (resources.isError) list = <LoadError what="the resources" onRetry={() => void resources.refetch()} retrying={resources.isFetching} />;
  else if (resources.data.items.length === 0 && query) list = <EmptyState title="Nothing matches.">Try part of a content type or SHA-256, or a state like “verified”.</EmptyState>;
  else if (resources.data.items.length === 0)
    list = (
      <EmptyState title="No resources yet.">
        Resources are files a revision ships to devices, such as translations or images. {canWrite ? "Upload one above." : "An owner, admin or developer can upload them."}
      </EmptyState>
    );
  else
    list = (
      <div aria-busy={resources.isFetching}>
        <DataTable
          minWidth="40rem"
          head={
            <>
              <Th>Type</Th>
              <Th className="text-right">Size</Th>
              <Th>SHA-256</Th>
              <Th>State</Th>
              <Th>Uploaded</Th>
            </>
          }
        >
          {resources.data.items.map((r) => {
            const state = resourceState[r.status] ?? { label: r.status, variant: "neutral" as const };
            const when = formatTimestamp(r.createTime);
            return (
              <Tr key={r.id}>
                <Td className="font-mono text-[13px]">{r.contentType}</Td>
                <Td className="text-right font-mono text-[13px]">{formatBytes(Number(r.sizeBytes))}</Td>
                <Td className="font-mono text-[13px]" title={r.sha256}>
                  {shortId(r.sha256)}
                </Td>
                <Td>
                  <Badge variant={state.variant}>{state.label}</Badge>
                  {r.rejectReason ? <span className="mt-1 block max-w-[32ch] text-xs text-destructive">{r.rejectReason}</span> : null}
                </Td>
                <Td className="text-muted-foreground">{when ? <time dateTime={when.iso}>{when.text}</time> : "—"}</Td>
              </Tr>
            );
          })}
        </DataTable>
        <Pager page={pages.page} nextToken={resources.data.next} onPrevious={pages.previous} onNext={pages.next} busy={resources.isFetching} />
      </div>
    );

  return (
    <div className="space-y-6">
      {canWrite ? (
        <div className={`${listStyle.panel} space-y-4`}>
          <FilePicker label="Choose files" files={queue.files} onPick={queue.pick} onRemove={queue.remove} accept={resourceAccept} hint={resourceHint} error={queue.error} disabled={busy} />
          <button type="button" className={buttonClass.primary} disabled={busy || queued.length === 0} onClick={() => void upload()}>
            <Upload aria-hidden />
            {busy ? "Uploading…" : queued.length > 1 ? `Upload ${queued.length} files` : "Upload"}
          </button>
          <p className="text-sm text-muted-foreground">PatchPilot checks each file&apos;s bytes against its type before a revision can use it.</p>
        </div>
      ) : null}
      <div className="space-y-3">
        <div className="flex justify-end">
          <SearchField label="Search resources" value={search} onChange={setSearch} />
        </div>
        {list}
      </div>
      {resources.data?.items.some(checking) ? <span className="sr-only" role="status">Some files are still being checked.</span> : null}
    </div>
  );
}
