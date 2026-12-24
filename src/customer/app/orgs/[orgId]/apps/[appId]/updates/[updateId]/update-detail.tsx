"use client";

import { UpdateStatus } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { formatTimestamp } from "../../../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { platformLabel } from "../../../../app-rules";
import { getUpdate, orgKeys } from "../../../../queries";
import { shortId, UpdateStatusBadge } from "../../update-status";
import { DeployForm } from "./deploy-form";

/** One update: its target, signature and every file with its verification status. */
export function UpdateDetail({ orgId, appId, updateId }: { orgId: string; appId: string; updateId: string }) {
  const q = useQuery({ queryKey: orgKeys.update(orgId, appId, updateId), queryFn: () => getUpdate(orgId, appId, updateId) });
  useEndSessionOnUnauthenticated(q.error);

  const back = (
    <Link
      href={`/orgs/${encodeURIComponent(orgId)}/apps/${encodeURIComponent(appId)}`}
      className="text-sm font-medium text-muted-foreground underline-offset-4 hover:underline"
    >
      ← App
    </Link>
  );

  if (q.isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        Loading update…
      </p>
    );
  }
  if (q.isError) {
    const code = rpcCode(q.error);
    if (code === "not_found" || code === "permission_denied") {
      return (
        <div className="space-y-4">
          {back}
          <div className="rounded-lg border border-border bg-card p-6">
            <h1 className="font-heading text-xl font-semibold">Update not found</h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">It may not exist, or it belongs to an organization you&apos;re not in.</p>
          </div>
        </div>
      );
    }
    return <LoadError what="this update" onRetry={() => void q.refetch()} retrying={q.isFetching} />;
  }

  const { update: u, files } = q.data;
  const signed = u.status === UpdateStatus.SIGNED;
  const drafted = formatTimestamp(u.createTime);
  const signedAt = formatTimestamp(u.signTime);
  return (
    <div className="space-y-8">
      <div>
        {back}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="break-all font-heading text-2xl font-semibold tracking-tight">Update {shortId(u.id)}</h1>
          <UpdateStatusBadge status={u.status} />
        </div>
        <p className="mt-1 break-all font-mono text-sm text-muted-foreground">{u.id}</p>
      </div>

      <section aria-labelledby="update-facts" className="rounded-lg border border-border bg-card p-6">
        <h2 id="update-facts" className="sr-only">
          Details
        </h2>
        <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Platform</dt>
            <dd>{platformLabel(u.platform)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Format</dt>
            <dd className="font-mono">{u.format}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Runtime</dt>
            <dd className="break-all font-mono">{u.runtimeId}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Manifest SHA-256</dt>
            <dd className="break-all font-mono">{u.manifestSha256}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Drafted</dt>
            <dd>
              {drafted ? <time dateTime={drafted.iso}>{drafted.text}</time> : "—"}
              {u.createdByToken ? " · CLI" : null}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Signature</dt>
            <dd>
              {signed ? (
                <>
                  Verified against root v{String(u.rootVersion)}
                  {signedAt ? (
                    <>
                      {" on "}
                      <time dateTime={signedAt.iso}>{signedAt.text}</time>
                    </>
                  ) : null}
                </>
              ) : (
                "Not signed yet. Sign it with: patchpilot update sign " + u.id + " --key <content key>"
              )}
            </dd>
          </div>
          {signed ? (
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Signed by content key{u.signerKeyIds.length > 1 ? "s" : ""}</dt>
              <dd className="break-all font-mono">{u.signerKeyIds.join(", ")}</dd>
            </div>
          ) : null}
        </dl>
      </section>

      {signed ? <DeployForm orgId={orgId} appId={appId} updateId={u.id} /> : null}

      <section aria-labelledby="files-heading" className="space-y-4">
        <h2 id="files-heading" className="font-heading text-lg font-semibold">
          Files ({files.length})
        </h2>
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Path</th>
                <th scope="col" className="px-4 py-3 font-medium">Kind</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Size</th>
                <th scope="col" className="px-4 py-3 font-medium">SHA-256</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {files.map((f) => (
                <tr key={f.path}>
                  <td className="break-all px-4 py-3 font-mono">{f.path}</td>
                  <td className="px-4 py-3">{f.kind === "hermes_bundle" ? "Hermes bundle" : "Asset"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatBytes(f.sizeBytes)}</td>
                  <td className="px-4 py-3 font-mono" title={f.sha256}>
                    {shortId(f.sha256)}
                  </td>
                  <td className="px-4 py-3">{f.status === "verified" ? "Verified" : f.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/** A byte count in B, KiB or MiB. */
export function formatBytes(n: bigint): string {
  const v = Number(n);
  if (v < 1024) return `${v} B`;
  if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KiB`;
  return `${(v / 1024 / 1024).toFixed(1)} MiB`;
}
