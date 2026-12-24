"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { useEndSessionOnUnauthenticated } from "../../../../session";
import { platformLabel } from "../../app-rules";
import { getApp, orgKeys } from "../../queries";
import { ReleaseHistory } from "./release-history";
import { RuntimeList } from "./runtime-list";
import { DeploymentList } from "./deployment-list";
import { UpdateList } from "./update-list";

/** One app: platforms, channels, deployments, updates, registered runtimes and store releases. */
export function AppDetail({ orgId, appId }: { orgId: string; appId: string }) {
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  useEndSessionOnUnauthenticated(app.error);

  const back = (
    <Link href={`/orgs/${encodeURIComponent(orgId)}`} className="text-sm font-medium text-muted-foreground underline-offset-4 hover:underline">
      ← Organization
    </Link>
  );

  if (app.isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        Loading app…
      </p>
    );
  }
  if (app.isError) {
    const code = rpcCode(app.error);
    if (code === "not_found" || code === "permission_denied") {
      return (
        <div className="space-y-4">
          {back}
          <div className="rounded-lg border border-border bg-card p-6">
            <h1 className="font-heading text-xl font-semibold">App not found</h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">It may not exist, or it belongs to an organization you&apos;re not in.</p>
          </div>
        </div>
      );
    }
    return <LoadError what="this app" onRetry={() => void app.refetch()} retrying={app.isFetching} />;
  }

  const a = app.data;
  return (
    <div className="space-y-8">
      <div>
        {back}
        <h1 className="mt-3 break-words font-heading text-2xl font-semibold tracking-tight sm:text-3xl">{a.name}</h1>
        <p className="mt-1 font-mono text-sm text-muted-foreground">{a.slug}</p>
      </div>

      <section aria-labelledby="platforms-heading" className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-6">
          <h2 id="platforms-heading" className="font-heading text-lg font-semibold">
            Platforms
          </h2>
          <dl className="mt-3 space-y-2 text-sm">
            {a.platforms.map((p) => (
              <div key={p.platform} className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted-foreground">{platformLabel(p.platform)}</dt>
                <dd className="break-all font-mono">{p.storeId}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rounded-lg border border-border bg-card p-6">
          <h2 className="font-heading text-lg font-semibold">Channels</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {a.channels.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono">{c.name}</span>
                {c.protected ? (
                  <span className="rounded-full border border-warning px-2.5 py-0.5 text-xs font-medium text-warning">Protected</span>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">Deployments to protected channels will need approval.</p>
        </div>
      </section>

      <DeploymentList orgId={orgId} appId={appId} />
      <UpdateList orgId={orgId} appId={appId} />
      <ReleaseHistory orgId={orgId} appId={appId} slug={a.slug} />
      <RuntimeList orgId={orgId} appId={appId} />
    </div>
  );
}
