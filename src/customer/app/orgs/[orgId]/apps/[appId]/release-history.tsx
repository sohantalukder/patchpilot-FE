"use client";

import { EmptyState, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { Pager } from "@patchpilot/ui/pager";
import { SearchField } from "@patchpilot/ui/search-field";
import { useQuery } from "@tanstack/react-query";

import { api } from "../../../../api";
import { formatTimestamp } from "../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel, shortFingerprint } from "../../app-rules";
import { getApp, orgKeys } from "../../queries";
import { usePagedList } from "../../use-paged-list";
import { CliCommand } from "./cli-command";
import { DataTable, Td, Th, Tr } from "./data-table";

/** Store releases, newest first. The CLI registers them; this view only reads. */
export function ReleaseHistory({ orgId, appId }: { orgId: string; appId: string }) {
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  const slug = app.data?.slug ?? "<app-slug>";
  const { search, setSearch, query, pages, list: releases } = usePagedList(orgKeys.releases(orgId, appId), async (req) => {
    const d = await api.apps.listReleases({ organizationId: orgId, appId, ...req });
    return { items: d.releases, next: d.nextPageToken };
  });
  useEndSessionOnUnauthenticated(releases.error);

  let body;
  if (releases.isPending) {
    body = (
      <Loading label="Loading releases…" shape="rows" />
    );
  } else if (releases.isError) {
    body = <LoadError what="the releases" onRetry={() => void releases.refetch()} retrying={releases.isFetching} />;
  } else if (releases.data.items.length === 0 && query) {
    body = <EmptyState title="Nothing matches.">Try part of a version, a build number or a runtime fingerprint.</EmptyState>;
  } else if (releases.data.items.length === 0) {
    body = (
      <EmptyState title="No releases yet.">
        <p>Register each store build from its project with the CLI:</p>
        <div className="mt-4 text-left">
          <CliCommand command={`patchpilot init --app ${slug}\npatchpilot release register --platform android --version 1.0.0 --build 1`} />
        </div>
      </EmptyState>
    );
  } else {
    body = (
      <div aria-busy={releases.isFetching}>
        <DataTable
          head={
            <>
              <Th>Platform</Th>
              <Th>Version</Th>
              <Th>Build</Th>
              <Th>Runtime</Th>
              <Th>Registered</Th>
            </>
          }
        >
          {releases.data.items.map((r) => {
            const when = formatTimestamp(r.createTime);
            return (
              <Tr key={r.id}>
                <Td>{platformLabel(r.platform)}</Td>
                <Td className="font-mono text-[13px]">{r.version}</Td>
                <Td className="font-mono text-[13px]">{r.build}</Td>
                <Td className="font-mono text-[13px]" title={r.fingerprint}>
                  {shortFingerprint(r.fingerprint)}
                </Td>
                <Td className="text-muted-foreground">
                  {when ? <time dateTime={when.iso}>{when.text}</time> : null}
                  {r.registeredByToken ? " · CLI" : null}
                </Td>
              </Tr>
            );
          })}
        </DataTable>
        <Pager page={pages.page} nextToken={releases.data.next} onPrevious={pages.previous} onNext={pages.next} busy={releases.isFetching} />
      </div>
    );
  }

  return (
    <section id="releases" aria-label="Releases" className="space-y-3">
      <div className="flex justify-end">
        <SearchField label="Search releases" value={search} onChange={setSearch} />
      </div>
      {body}
    </section>
  );
}
