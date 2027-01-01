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
import { mapStatus, otaMapsNote, shortBundle, symbolKind, uploadMapCommand } from "./source-map-rules";

/** The app's newest uploaded symbol files (ListSymbolFiles), so a team sees which builds have their files. */
export function SourceMapList({ orgId, appId, reactNative = true }: { orgId: string; appId: string; reactNative?: boolean }) {
  const files = useQuery({
    queryKey: orgKeys.symbolFiles(orgId, appId),
    queryFn: () => api.monitoring.listSymbolFiles({ organizationId: orgId, appId }),
  });
  useEndSessionOnUnauthenticated(files.error);

  if (files.isPending) return <Loading label="Loading source maps…" shape="rows" />;
  if (files.isError) {
    return <MonitoringLoadState error={files.error} what="the source maps" missing="App not found." onRetry={() => void files.refetch()} retrying={files.isFetching} />;
  }
  if (files.data.files.length === 0 && !reactNative) {
    return (
      <EmptyState title="No symbol files yet.">
        <p>Upload each store build&apos;s files from CI so crashes show function names, files and lines:</p>
        <div className="mt-3 space-y-2">
          <CliCommand command="patchpilot symbols upload --r8 <mapping.txt> --app-build <versionCode>" />
          <CliCommand command="patchpilot symbols upload --native <app.android-arm64.symbols or an unstripped .so>" />
          <CliCommand command="patchpilot symbols upload --dsym <App.app.dSYM>" />
        </div>
      </EmptyState>
    );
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
          <Th>Kind</Th>
          <Th>For</Th>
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
        const kind = symbolKind(f.kind);
        const id = f.debugId || f.bundleSha256;
        return (
          <Tr key={`${f.platform}-${f.kind}-${id}`}>
            <Td>{kind.label}</Td>
            <Td>
              <span className="inline-flex items-center gap-2">
                <span className="font-mono text-[13px]" title={`${kind.id} ${id}`}>
                  {shortBundle(id)}
                </span>
                <CopyId id={id} what={kind.id} />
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
