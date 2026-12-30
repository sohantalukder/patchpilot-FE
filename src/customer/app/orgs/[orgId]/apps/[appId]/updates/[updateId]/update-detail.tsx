"use client";

import { UpdateStatus } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { DetailList, EmptyState, PageHeader, Section, panelClass, Loading } from "@patchpilot/ui/page";
import { LoadError } from "@patchpilot/ui/load-error";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { formatTimestamp } from "../../../../../../dates";
import { routes } from "../../../../../../routes";
import { useEndSessionOnUnauthenticated } from "../../../../../../session";
import { platformLabel } from "../../../../app-rules";
import { getApp, getUpdate, orgKeys } from "../../../../queries";
import { CopyId } from "../../copy-id";
import { CliCommand } from "../../cli-command";
import { DataTable, Td, Th, Tr } from "../../data-table";
import { shortId, updateLabel, UpdateStatusBadge } from "../../update-status";
import { DeployForm } from "./deploy-form";
import { UpdateHealth } from "./update-health";
import { UpdateProblems } from "./update-problems";

/** One update: title and status, then its content, signature and deployment beside a details card. */
export function UpdateDetail({ orgId, appId, updateId }: { orgId: string; appId: string; updateId: string }) {
  const q = useQuery({ queryKey: orgKeys.update(orgId, appId, updateId), queryFn: () => getUpdate(orgId, appId, updateId) });
  const app = useQuery({ queryKey: orgKeys.app(orgId, appId), queryFn: () => getApp(orgId, appId) });
  useEndSessionOnUnauthenticated(q.error);

  if (q.isPending) {
    return (
      <Loading label="Loading update…" shape="text" />
    );
  }
  if (q.isError) {
    const code = rpcCode(q.error);
    if (code === "not_found" || code === "permission_denied") {
      return (
        <div className="mx-auto max-w-xl">
          <h1 className="sr-only">Update not found</h1>
          <EmptyState
            title="Update not found."
            action={
              <Link href={routes.app(orgId, appId)} className="font-medium text-foreground underline">
                Back to the app
              </Link>
            }
          >
            It may not exist, or it belongs to an organization you&apos;re not in.
          </EmptyState>
        </div>
      );
    }
    return <LoadError what="this update" onRetry={() => void q.refetch()} retrying={q.isFetching} />;
  }

  const { update: u, files } = q.data;
  const signed = u.status === UpdateStatus.SIGNED;
  const drafted = formatTimestamp(u.createTime);
  const signedAt = formatTimestamp(u.signTime);
  const total = files.reduce((sum, f) => sum + f.sizeBytes, 0n);

  return (
    <div className="space-y-8">
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span>
              {updateLabel(u.number)}
            </span>
            <UpdateStatusBadge status={u.status} />
          </span>
        }
        description={signed ? "Signed with your content key. Request a deployment to roll it out on a channel." : "A draft. Sign it with your content key in the CLI before it can be deployed."}
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-10">
          {signed ? (
            <Section id="deploy" title="Deploy" description="Request a deployment of this update to one of the app's channels.">
              <DeployForm orgId={orgId} appId={appId} updateId={u.id} />
            </Section>
          ) : null}
          {signed ? <UpdateHealth orgId={orgId} appId={appId} updateId={u.id} /> : null}
          {signed ? <UpdateProblems orgId={orgId} appId={appId} updateId={u.id} /> : null}
          <Section id="content" title="Content" description="Every file in the update and whether the API verified it against the manifest.">
          <dl className="mb-3 flex flex-wrap gap-x-2 text-sm">
            <dt className="text-muted-foreground">Manifest SHA-256:</dt>
            <dd className="break-all font-mono text-[13px]">{u.manifestSha256}</dd>
          </dl>
          <DataTable
            minWidth="40rem"
            head={
              <>
                <Th>Path</Th>
                <Th>Kind</Th>
                <Th className="text-right">Size</Th>
                <Th>SHA-256</Th>
                <Th>Status</Th>
              </>
            }
          >
            {files.map((f) => (
              <Tr key={f.path}>
                <Td className="break-all font-mono text-[13px]">{f.path}</Td>
                <Td>{f.kind === "hermes_bundle" ? "Hermes bundle" : "Asset"}</Td>
                <Td className="text-right font-mono text-[13px]">{formatBytes(f.sizeBytes)}</Td>
                <Td className="font-mono text-[13px]" title={f.sha256}>
                  {shortId(f.sha256)}
                </Td>
                <Td>{f.status === "verified" ? <Badge variant="success">Verified</Badge> : <Badge variant="neutral">{f.status}</Badge>}</Td>
              </Tr>
            ))}
          </DataTable>
        </Section>

        <Section id="signature" title="Signature">
          {signed ? (
            <dl className={`${panelClass} grid gap-x-8 gap-y-2 p-5 text-sm sm:grid-cols-[10rem_1fr]`}>
              <dt className="text-muted-foreground">Verification</dt>
              <dd>
                Verified against root v{String(u.rootVersion)}
                {signedAt ? (
                  <>
                    {" on "}
                    <time dateTime={signedAt.iso}>{signedAt.text}</time>
                  </>
                ) : null}
              </dd>
              <dt className="text-muted-foreground">Content key{u.signerKeyIds.length > 1 ? "s" : ""}</dt>
              <dd className="break-all font-mono text-[13px]">{u.signerKeyIds.join(", ")}</dd>
            </dl>
          ) : (
            <EmptyState title="Not signed yet.">
              <p>Sign it with your content key. The key never leaves your machine.</p>
              <div className="mt-4 text-left">
                <CliCommand command={`patchpilot update sign ${u.id} --key <content key>`} />
              </div>
            </EmptyState>
          )}
        </Section>

      </div>
      <aside className="space-y-4 lg:sticky lg:top-32">
        <DetailList
          title="Details"
          items={[
            { label: "Update ID", value: <CopyId id={u.id} what="update" /> },
            ...(app.data ? [{ label: "App", value: app.data.name }] : []),
            { label: "Platform", value: platformLabel(u.platform) },
            { label: "Runtime ID", value: <CopyId id={u.runtimeId} what="runtime" /> },
            { label: "Format", value: u.format },
            { label: "Size", value: `${formatBytes(total)} in ${files.length} ${files.length === 1 ? "file" : "files"}` },
            {
              label: "Drafted",
              value: (
                <>
                  {drafted ? <time dateTime={drafted.iso}>{drafted.text}</time> : "—"}
                  {u.createdByToken ? " · CLI" : null}
                </>
              ),
            },
          ]}
        />
      </aside>
      </div>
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
