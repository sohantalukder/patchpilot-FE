"use client";

import { EmptyState, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";

import { api } from "../../../../api";
import { formatTimestamp } from "../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel, shortFingerprint } from "../../app-rules";
import { orgKeys } from "../../queries";
import { usePagedList } from "../../use-paged-list";
import { DataTable, Td, Th, Tr } from "./data-table";

/** Registered native runtimes. A build only ever runs JavaScript made for its own runtime. */
export function RuntimeList({ orgId, appId }: { orgId: string; appId: string }) {
  const { search, setSearch, query, pages, list: runtimes } = usePagedList(orgKeys.runtimes(orgId, appId), async (req) => {
    const d = await api.apps.listRuntimes({ organizationId: orgId, appId, ...req });
    return { items: d.runtimes, next: d.nextPageToken };
  });
  useEndSessionOnUnauthenticated(runtimes.error);

  let body;
  if (runtimes.isPending) {
    body = (
      <Loading label="Loading runtimes…" shape="rows" />
    );
  } else if (runtimes.isError) {
    body = <LoadError what="the runtimes" onRetry={() => void runtimes.refetch()} retrying={runtimes.isFetching} />;
  } else if (runtimes.data.items.length === 0) {
    body = query ? (
      <EmptyState title="Nothing matches.">Try part of a fingerprint, a React Native or Hermes version, or a build variant.</EmptyState>
    ) : (
      <EmptyState title="No runtimes yet.">Registering a release registers its runtime.</EmptyState>
    );
  } else {
    body = (
      <div aria-busy={runtimes.isFetching}>
        <DataTable
          minWidth="40rem"
          head={
            <>
              <Th>Fingerprint</Th>
              <Th>Platform</Th>
              <Th>Built with</Th>
              <Th>Releases</Th>
            </>
          }
        >
          {runtimes.data.items.map((rt) => {
            const when = formatTimestamp(rt.createTime);
            return (
              <Tr key={rt.id}>
                <Td className="font-mono text-[13px]" title={rt.fingerprint}>
                  {shortFingerprint(rt.fingerprint)}
                </Td>
                <Td>{platformLabel(rt.platform)}</Td>
                <Td className="text-muted-foreground">
                  React Native {rt.frameworkVersion} · Hermes {rt.engineVersion} · {rt.buildVariant}
                </Td>
                <Td className="text-muted-foreground">
                  {rt.releaseCount === 1 ? "1 release" : `${rt.releaseCount} releases`}
                  {when ? (
                    <>
                      {" · since "}
                      <time dateTime={when.iso}>{when.text}</time>
                    </>
                  ) : null}
                </Td>
              </Tr>
            );
          })}
        </DataTable>
        <Pager page={pages.page} nextToken={runtimes.data.next} onPrevious={pages.previous} onNext={pages.next} busy={runtimes.isFetching} />
      </div>
    );
  }

  return (
    <section id="runtimes" aria-label="Runtimes" className="space-y-3">
      <div className="flex justify-end">
        <SearchField label="Search runtimes" value={search} onChange={setSearch} />
      </div>
      {body}
    </section>
  );
}
