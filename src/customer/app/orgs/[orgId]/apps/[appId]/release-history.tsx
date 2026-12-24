"use client";

import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";

import { formatTimestamp } from "../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel, shortFingerprint } from "../../app-rules";
import { listReleases, orgKeys } from "../../queries";

/** Store releases, newest first. The CLI registers them; this view only reads. */
export function ReleaseHistory({ orgId, appId, slug }: { orgId: string; appId: string; slug: string }) {
  const releases = useQuery({ queryKey: orgKeys.releases(orgId, appId), queryFn: () => listReleases(orgId, appId) });
  useEndSessionOnUnauthenticated(releases.error);

  let body;
  if (releases.isPending) {
    body = (
      <p role="status" className="text-muted-foreground">
        Loading releases…
      </p>
    );
  } else if (releases.isError) {
    body = <LoadError what="the releases" onRetry={() => void releases.refetch()} retrying={releases.isFetching} />;
  } else if (releases.data.length === 0) {
    body = (
      <div className="rounded-lg border border-dashed border-border p-6">
        <p className="font-medium">No releases yet.</p>
        <p className="mt-1 max-w-prose text-sm leading-6 text-muted-foreground">Register each store build from its project with the CLI:</p>
        <pre className="mt-3 overflow-x-auto rounded-md border border-border bg-background p-3 font-mono text-sm">
          {`patchpilot init --app ${slug}\npatchpilot release register --platform android --version 1.0.0 --build 1`}
        </pre>
      </div>
    );
  } else {
    body = (
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Platform</th>
              <th scope="col" className="px-4 py-3 font-medium">Version</th>
              <th scope="col" className="px-4 py-3 font-medium">Build</th>
              <th scope="col" className="px-4 py-3 font-medium">Runtime</th>
              <th scope="col" className="px-4 py-3 font-medium">Registered</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {releases.data.map((r) => {
              const when = formatTimestamp(r.createTime);
              return (
                <tr key={r.id}>
                  <td className="px-4 py-3">{platformLabel(r.platform)}</td>
                  <td className="px-4 py-3 font-mono">{r.version}</td>
                  <td className="px-4 py-3 font-mono">{r.build}</td>
                  <td className="px-4 py-3 font-mono" title={r.fingerprint}>
                    {shortFingerprint(r.fingerprint)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {when ? <time dateTime={when.iso}>{when.text}</time> : null}
                    {r.registeredByToken ? " · CLI" : null}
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
    <section aria-labelledby="releases-heading" className="space-y-4">
      <h2 id="releases-heading" className="font-heading text-lg font-semibold">
        Release history
      </h2>
      {body}
    </section>
  );
}
