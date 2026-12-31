"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";

import { api } from "../../../../../api";
import { formatRelative } from "../../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { orgKeys } from "../../../queries";
import { CliCommand } from "../cli-command";
import { CopyId } from "../copy-id";
import { DataTable, Td, Th, Tr } from "../data-table";
import { platformName } from "./issue-rules";
import { MonitoringLoadState } from "./monitoring-load-state";
import { mapStatus, otaMapsNote, shortBundle, uploadMapCommand } from "./source-map-rules";

/** The app's newest uploaded source maps (ListSymbolFiles), so a team sees which builds have their files. */
export function SourceMapList({ orgId, appId }: { orgId: string; appId: string }) {
  const files = useQuery({
    queryKey: orgKeys.symbolFiles(orgId, appId),
    queryFn: () => api.monitoring.listSymbolFiles({ organizationId: orgId, appId }),
  });
  useEndSessionOnUnauthenticated(files.error);

  if (files.isPending) return <Loading label="Loading source maps…" shape="rows" />;
  if (files.isError) {
    return <MonitoringLoadState error={files.error} what="the source maps" missing="App not found." onRetry={() => void files.refetch()} retrying={files.isFetching} />;
  }
  if (files.data.files.length === 0) {
    return (
      <EmptyState title="No source maps yet.">
        <p>{otaMapsNote} From a store build, run:</p>
        <div className="mt-3">
          <CliCommand command={uploadMapCommand("<android|ios>")} />
        </div>
      </EmptyState>
    );
  }
  return (
    <DataTable
      minWidth="44rem"
      head={
        <>
          <Th>Bundle</Th>
          <Th>Platform</Th>
          <Th>App version</Th>
          <Th>Status</Th>
          <Th>Uploaded</Th>
        </>
      }
    >
      {files.data.files.map((f) => {
        const status = mapStatus(f.status);
        const at = formatRelative(f.createTime);
        return (
          <Tr key={`${f.platform}-${f.bundleSha256}`}>
            <Td>
              <span className="inline-flex items-center gap-2">
                <span className="font-mono text-[13px]" title={f.bundleSha256}>
                  {shortBundle(f.bundleSha256)}
                </span>
                <CopyId id={f.bundleSha256} what="bundle" />
              </span>
            </Td>
            <Td>{platformName(f.platform)}</Td>
            <Td className="font-mono text-[13px]">{f.appVersion || "—"}</Td>
            <Td className="whitespace-normal">
              <Badge variant={status.tone}>{status.label}</Badge>
              {f.status === "rejected" && f.rejectReason ? <span className="mt-1 block max-w-[40ch] text-xs text-muted-foreground">{f.rejectReason}</span> : null}
            </Td>
            <Td className="text-muted-foreground">{at ? <time dateTime={at.iso} title={at.full}>{at.text}</time> : "—"}</Td>
          </Tr>
        );
      })}
    </DataTable>
  );
}
