"use client";

import { Platform } from "@patchpilot/api/customer";
import { EmptyState, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { formatTimestamp } from "../../../../dates";
import { routes } from "../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel, updateCreateCommand } from "../../app-rules";
import { getApp, listUpdates, orgKeys } from "../../queries";
import { CliCommand } from "./cli-command";
import { DataTable, Td, Th, Tr } from "./data-table";
import { updateLabel, UpdateStatusBadge } from "./update-status";

/** Updates, newest first. The CLI uploads, drafts and signs them; this view only reads. */
export function UpdateList({ orgId, appId }: { orgId: string; appId: string }) {
  const updates = useQuery({ queryKey: orgKeys.updates(orgId, appId), queryFn: () => listUpdates(orgId, appId) });
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  useEndSessionOnUnauthenticated(updates.error);

  let body;
  if (updates.isPending) {
    body = (
      <Loading label="Loading updates…" shape="rows" />
    );
  } else if (updates.isError) {
    body = <LoadError what="the updates" onRetry={() => void updates.refetch()} retrying={updates.isFetching} />;
  } else if (updates.data.length === 0) {
    body = (
      <EmptyState title="No updates yet.">
        <p>
          Code updates are for React Native apps: upload a Hermes bundle and its assets, then sign the draft with your content key. The key never
          leaves your machine. Flutter, Kotlin, Swift and KMP apps can&apos;t take code updates; ship config, flags and files from{" "}
          <Link href={routes.appData(orgId, appId)} className="font-medium text-foreground underline underline-offset-4">
            Data
          </Link>{" "}
          instead.
        </p>
        <div className="mt-4 text-left">
          <CliCommand command={(app.data?.platforms ?? []).map((p) => updateCreateCommand(p.platform)).join("\n") || updateCreateCommand(Platform.ANDROID)} />
        </div>
      </EmptyState>
    );
  } else {
    body = (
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
        {updates.data.map((u) => {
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
    );
  }

  return (
    <section id="updates" aria-label="Updates">
      {body}
    </section>
  );
}
