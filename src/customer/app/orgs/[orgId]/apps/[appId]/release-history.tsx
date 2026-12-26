"use client";

import { EmptyState, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";

import { formatTimestamp } from "../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel, shortFingerprint } from "../../app-rules";
import { getApp, listReleases, orgKeys } from "../../queries";
import { CliCommand } from "./cli-command";
import { DataTable, Td, Th, Tr } from "./data-table";

/** Store releases, newest first. The CLI registers them; this view only reads. */
export function ReleaseHistory({ orgId, appId }: { orgId: string; appId: string }) {
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  const slug = app.data?.slug ?? "<app-slug>";
  const releases = useQuery({ queryKey: orgKeys.releases(orgId, appId), queryFn: () => listReleases(orgId, appId) });
  useEndSessionOnUnauthenticated(releases.error);

  let body;
  if (releases.isPending) {
    body = (
      <Loading label="Loading releases…" shape="rows" />
    );
  } else if (releases.isError) {
    body = <LoadError what="the releases" onRetry={() => void releases.refetch()} retrying={releases.isFetching} />;
  } else if (releases.data.length === 0) {
    body = (
      <EmptyState title="No releases yet.">
        <p>React Native apps register each store build from the project with the CLI. Flutter, Kotlin, Swift and KMP apps don&apos;t need releases; they use Data.</p>
        <div className="mt-4 text-left">
          <CliCommand command={`patchpilot init --app ${slug}\npatchpilot release register --platform android --version 1.0.0 --build 1`} />
        </div>
      </EmptyState>
    );
  } else {
    body = (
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
        {releases.data.map((r) => {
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
    );
  }

  return (
    <section id="releases" aria-label="Releases">
      {body}
    </section>
  );
}
