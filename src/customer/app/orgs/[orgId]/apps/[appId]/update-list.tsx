"use client";

import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { formatTimestamp } from "../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel } from "../../app-rules";
import { listUpdates, orgKeys } from "../../queries";
import { shortId, UpdateStatusBadge } from "./update-status";

/** Updates, newest first. The CLI uploads, drafts and signs them; this view only reads. */
export function UpdateList({ orgId, appId }: { orgId: string; appId: string }) {
  const updates = useQuery({ queryKey: orgKeys.updates(orgId, appId), queryFn: () => listUpdates(orgId, appId) });
  useEndSessionOnUnauthenticated(updates.error);

  let body;
  if (updates.isPending) {
    body = (
      <p role="status" className="text-muted-foreground">
        Loading updates…
      </p>
    );
  } else if (updates.isError) {
    body = <LoadError what="the updates" onRetry={() => void updates.refetch()} retrying={updates.isFetching} />;
  } else if (updates.data.length === 0) {
    body = (
      <div className="rounded-lg border border-dashed border-border p-6">
        <p className="font-medium">No updates yet.</p>
        <p className="mt-1 max-w-prose text-sm leading-6 text-muted-foreground">
          Upload a Hermes bundle and its assets, then sign the draft with your content key. The key never leaves your machine.
        </p>
        <pre className="mt-3 overflow-x-auto rounded-md border border-border bg-background p-3 font-mono text-sm">
          {"patchpilot update create --platform android --bundle index.android.bundle --assets assets --key content.pem"}
        </pre>
      </div>
    );
  } else {
    body = (
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Update</th>
              <th scope="col" className="px-4 py-3 font-medium">Platform</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 font-medium">Files</th>
              <th scope="col" className="px-4 py-3 font-medium">Drafted</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {updates.data.map((u) => {
              const when = formatTimestamp(u.createTime);
              return (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-mono">
                    <Link
                      href={`/orgs/${encodeURIComponent(orgId)}/apps/${encodeURIComponent(appId)}/updates/${encodeURIComponent(u.id)}`}
                      className="underline underline-offset-4 hover:text-foreground"
                      aria-label={`Update ${u.id}`}
                    >
                      {shortId(u.id)}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{platformLabel(u.platform)}</td>
                  <td className="px-4 py-3">
                    <UpdateStatusBadge status={u.status} />
                  </td>
                  <td className="px-4 py-3">{u.artifactCount}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {when ? <time dateTime={when.iso}>{when.text}</time> : null}
                    {u.createdByToken ? " · CLI" : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section aria-labelledby="updates-heading" className="space-y-4">
      <h2 id="updates-heading" className="font-heading text-lg font-semibold">
        Updates
      </h2>
      {body}
    </section>
  );
}
