"use client";

import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";

import { formatTimestamp } from "../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel, shortFingerprint } from "../../app-rules";
import { listRuntimes, orgKeys } from "../../queries";

/** Registered native runtimes. A build only ever runs JavaScript made for its own runtime. */
export function RuntimeList({ orgId, appId }: { orgId: string; appId: string }) {
  const runtimes = useQuery({ queryKey: orgKeys.runtimes(orgId, appId), queryFn: () => listRuntimes(orgId, appId) });
  useEndSessionOnUnauthenticated(runtimes.error);

  let body;
  if (runtimes.isPending) {
    body = (
      <p role="status" className="text-muted-foreground">
        Loading runtimes…
      </p>
    );
  } else if (runtimes.isError) {
    body = <LoadError what="the runtimes" onRetry={() => void runtimes.refetch()} retrying={runtimes.isFetching} />;
  } else if (runtimes.data.length === 0) {
    body = <p className="text-sm text-muted-foreground">No runtimes yet. Registering a release registers its runtime.</p>;
  } else {
    body = (
      <ul className="divide-y divide-border rounded-lg border border-border bg-card">
        {runtimes.data.map((rt) => {
          const when = formatTimestamp(rt.createTime);
          return (
            <li key={rt.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
              <div className="min-w-0">
                <p className="break-all font-mono text-sm" title={rt.fingerprint}>
                  {shortFingerprint(rt.fingerprint)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {platformLabel(rt.platform)} · React Native {rt.frameworkVersion} · Hermes {rt.engineVersion} · {rt.buildVariant}
                </p>
              </div>
              <p className="text-sm text-muted-foreground">
                {rt.releaseCount === 1 ? "1 release" : `${rt.releaseCount} releases`}
                {when ? (
                  <>
                    {" · since "}
                    <time dateTime={when.iso}>{when.text}</time>
                  </>
                ) : null}
              </p>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <section aria-labelledby="runtimes-heading" className="space-y-4">
      <div>
        <h2 id="runtimes-heading" className="font-heading text-lg font-semibold">
          Runtimes
        </h2>
        <p className="mt-1 max-w-prose text-sm leading-6 text-muted-foreground">
          Each runtime is one set of native code. A native change gives a new runtime, so updates are never sent to a build they weren&apos;t made for.
        </p>
      </div>
      {body}
    </section>
  );
}
