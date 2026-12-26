"use client";

import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { formatTimestamp } from "../../../../dates";
import { routes } from "../../../../routes";
import { platformLabel } from "../../app-rules";
import { listReleases, listUpdates, orgKeys } from "../../queries";
import { DataTable, Td, Th, Tr } from "./data-table";
import { releaseRows } from "./overview-metrics";
import { updateLabel } from "./update-status";

/** Store releases, newest first, each with the latest update built for it. */
export function ReleasesTable({ orgId, appId, limit = 6 }: { orgId: string; appId: string; limit?: number }) {
  const releases = useQuery({ queryKey: orgKeys.releases(orgId, appId), queryFn: () => listReleases(orgId, appId) });
  const updates = useQuery({ queryKey: orgKeys.updates(orgId, appId), queryFn: () => listUpdates(orgId, appId) });
  if (releases.isError) return <LoadError what="releases" onRetry={() => void releases.refetch()} retrying={releases.isFetching} />;
  if (releases.isPending) return <Loading label="Loading releases…" shape="rows" />;
  if (releases.data.length === 0) {
    return <EmptyState title="No store releases yet.">React Native apps register each store build from the CLI with patchpilot release register; each code update targets the runtime of a release. Other frameworks don&apos;t need releases.</EmptyState>;
  }
  const rows = releaseRows(releases.data, updates.data ?? []).slice(0, limit);
  return (
    <DataTable
      head={
        <>
          <Th>Version</Th>
          <Th>Platform</Th>
          <Th>Latest update</Th>
          <Th className="text-right">Updates</Th>
          <Th>Registered</Th>
        </>
      }
    >
      {rows.map(({ release: r, latestUpdate, updates: count }) => {
        const when = formatTimestamp(r.createTime);
        return (
          <Tr key={r.id}>
            <Td className="font-medium">
              {r.version} <span className="font-mono text-xs text-muted-foreground">({r.build})</span>
            </Td>
            <Td>{platformLabel(r.platform)}</Td>
            <Td>
              {latestUpdate ? (
                <Link href={routes.update(orgId, appId, latestUpdate.id)} className="hover:underline">
                  {updateLabel(latestUpdate.number)}
                </Link>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </Td>
            <Td className="text-right">{count}</Td>
            <Td>{when ? <time dateTime={when.iso}>{when.text}</time> : "—"}</Td>
          </Tr>
        );
      })}
    </DataTable>
  );
}
