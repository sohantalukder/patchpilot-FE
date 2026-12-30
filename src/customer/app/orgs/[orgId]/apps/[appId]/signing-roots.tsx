"use client";

import type { SigningRoot } from "@patchpilot/api/customer";
import { Badge } from "@patchpilot/ui/components/badge";
import { helpLinks } from "@patchpilot/ui/help-links";
import { LoadError } from "@patchpilot/ui/load-error";
import { EmptyState, Loading, Section } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";

import { formatTimestamp } from "../../../../dates";
import { useEndSessionOnUnauthenticated } from "../../../../session";
import { listRoots, orgKeys } from "../../queries";
import { CliCommand } from "./cli-command";
import { CopyId } from "./copy-id";
import { DataTable, Td, Th, Tr } from "./data-table";
import { roleLabel, rootStatus, shortKeyId, type RootStatus } from "./key-rules";

const guide = `${helpLinks[0]!.href}/signing#rotation`;

const statusBadge: Record<RootStatus, { label: string; variant: "success" | "warning" | "danger" | "neutral" }> = {
  current: { label: "In use", variant: "success" },
  expiring: { label: "Expires soon", variant: "warning" },
  expired: { label: "Expired", variant: "danger" },
  replaced: { label: "Replaced", variant: "neutral" },
};

/** The app's signing roots, read-only (ADR-0025): the current one in full, earlier versions folded away, and how to rotate in the CLI. */
export function SigningRoots({ orgId, appId }: { orgId: string; appId: string }) {
  const roots = useQuery({ queryKey: orgKeys.roots(orgId, appId), queryFn: () => listRoots(orgId, appId) });
  useEndSessionOnUnauthenticated(roots.error);

  if (roots.isPending) return <Loading label="Loading signing keys…" shape="rows" />;
  if (roots.isError) return <LoadError what="the signing keys" onRetry={() => void roots.refetch()} retrying={roots.isFetching} />;

  const [current, ...earlier] = roots.data;
  return (
    <div className="space-y-8">
      {current ? (
        <RootCard root={current} />
      ) : (
        <EmptyState title="No signing root yet.">
          Generate your keys and upload the first root from the CLI. Until then, updates and data revisions for this app can&apos;t be signed.
        </EmptyState>
      )}
      {earlier.length > 0 ? (
        <details className="group">
          <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
            Earlier versions ({earlier.length})
          </summary>
          <div className="mt-4 space-y-6">
            {earlier.map((r) => (
              <RootCard key={r.version.toString()} root={r} />
            ))}
          </div>
        </details>
      ) : null}
      <Section
        id="rotate"
        title={current ? "Rotate a key" : "Upload the first root"}
        description={
          <>
            Keys are created, signed with and rotated in the CLI, on your own machines. Start from the current root, then follow the{" "}
            <a href={guide} target="_blank" rel="noreferrer" className="font-medium text-foreground underline underline-offset-2">
              key rotation guide
            </a>
            . To check a key file against this list, run <code className="font-mono text-[13px]">patchpilot keys show --key &lt;file&gt;</code>.
          </>
        }
      >
        <CliCommand command={current ? "patchpilot root pull --out current.json" : "patchpilot keys generate --out root-1.pem"} />
      </Section>
    </div>
  );
}

/** One root version: status, dates, signature thresholds and its keys. */
function RootCard({ root }: { root: SigningRoot }) {
  const status = statusBadge[rootStatus(root)];
  const uploaded = formatTimestamp(root.createTime);
  const expires = formatTimestamp(root.expireTime);
  const id = `root-v${root.version}`;
  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id={`${id}-heading`} className="text-base font-semibold tracking-tight">
          Root version {root.version.toString()}
        </h2>
        <Badge variant={status.variant}>{status.label}</Badge>
        <p className="text-sm text-muted-foreground">
          {uploaded ? (
            <>
              Uploaded <time dateTime={uploaded.iso}>{uploaded.text}</time>
            </>
          ) : null}
          {expires ? (
            <>
              {" · "}
              {rootStatus(root) === "expired" ? "expired" : "expires"} <time dateTime={expires.iso}>{expires.text}</time>
            </>
          ) : null}
        </p>
      </div>
      <p className="max-w-[75ch] text-sm text-muted-foreground">
        Updates and data revisions need {signatures(root.contentThreshold, "content")}. Rollouts to {root.deploymentChannels.join(", ")} need{" "}
        {signatures(root.deploymentThreshold, "deployment")}. A new root needs {signatures(root.rootThreshold, "root")}.
      </p>
      <DataTable
        minWidth="32rem"
        head={
          <>
            <Th>Key ID</Th>
            <Th>Role</Th>
            <Th>
              <span className="sr-only">Copy</span>
            </Th>
          </>
        }
      >
        {root.keys.map((k) => (
          <Tr key={k.keyId}>
            <Td className="font-mono text-[13px]" title={k.keyId}>
              {shortKeyId(k.keyId)}
            </Td>
            <Td>{roleLabel(k.roles)}</Td>
            <Td className="text-right">
              <CopyId id={k.keyId} what={`${roleLabel(k.roles).toLowerCase()} key`} />
            </Td>
          </Tr>
        ))}
      </DataTable>
    </section>
  );
}

function signatures(n: number, role: string): string {
  return n === 1 ? `1 ${role} signature` : `${n} ${role} signatures`;
}
