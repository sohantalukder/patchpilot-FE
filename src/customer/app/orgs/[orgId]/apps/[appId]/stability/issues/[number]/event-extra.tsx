"use client";

import type { EventFile, IssueEvent, ViewNode } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { formatBytes } from "@patchpilot/ui/file-picker";
import { useMutation } from "@tanstack/react-query";
import { Download } from "lucide-react";

import { api } from "../../../../../../../api";
import { SectionCard } from "./event-sections";

/** An extra value as people read it: text without its quotes, numbers and booleans as they are. */
export function extraText(json: string): string {
  try {
    const v: unknown = JSON.parse(json);
    return typeof v === "string" ? v : String(v);
  } catch {
    return json;
  }
}

/** The app's additional data on the event (ADR-0051 §2), by key. */
export function AdditionalData({ event }: { event: IssueEvent }) {
  const rows = Object.entries(event.extra).sort(([a], [b]) => a.localeCompare(b));
  if (rows.length === 0) return null;
  return (
    <SectionCard id="extra" title="Additional data">
      <dl className="divide-y text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-2">
            <dt className="font-mono text-[13px] text-muted-foreground">{k}</dt>
            <dd className="min-w-0 font-mono text-[13px] break-words">{extraText(v)}</dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  );
}

/** How many views a tree holds. */
export function countViews(n: ViewNode): number {
  return 1 + n.children.reduce((sum, c) => sum + countViews(c), 0);
}

function Node({ node, depth }: { node: ViewNode; depth: number }) {
  const frame = `${Math.round(node.x)},${Math.round(node.y)} ${Math.round(node.width)}×${Math.round(node.height)}`;
  const label = (
    <span className={node.visible ? "" : "text-muted-foreground"}>
      <span className="font-medium">{node.class}</span>
      {node.identifier ? <span className="text-info"> #{node.identifier}</span> : null}
      <span className="text-muted-foreground"> {frame}</span>
      {node.visible ? null : <span className="text-muted-foreground"> (hidden)</span>}
    </span>
  );
  if (node.children.length === 0) return <li className="py-0.5 pl-5">{label}</li>;
  return (
    <li className="py-0.5">
      <details open={depth < 3}>
        <summary className="cursor-pointer rounded px-1 hover:bg-accent">{label}</summary>
        <ul className="ml-2 border-l pl-2">
          {node.children.map((c, i) => (
            <Node key={i} node={c} depth={depth + 1} />
          ))}
        </ul>
      </details>
    </li>
  );
}

/** The native view tree at the error (ADR-0051 §4): classes, identifiers and frames in points, never text. */
export function ViewHierarchy({ event }: { event: IssueEvent }) {
  const root = event.viewHierarchy;
  if (!root) return null;
  return (
    <SectionCard id="views" title="View hierarchy" meta={`${countViews(root).toLocaleString("en-US")} views`}>
      <ul aria-label="View hierarchy" className="max-h-[32rem] overflow-auto p-3 font-mono text-[12px] leading-5">
        <Node node={root} depth={0} />
      </ul>
    </SectionCard>
  );
}

/** What the console says in place of a file it can't offer. */
export const fileStateText: Record<string, string> = {
  waiting: "Not sent yet",
  rejected: "Not kept: it didn't match its type",
  deleted: "Deleted: files are kept 14 days",
};

/** Hands the browser the bytes to save; never opened or shown in the page. */
function save(bytes: Uint8Array, name: string) {
  const url = URL.createObjectURL(new Blob([bytes.slice()], { type: "application/octet-stream" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function FileRow({ orgId, appId, file }: { orgId: string; appId: string; file: EventFile }) {
  const get = useMutation({
    mutationFn: () => api.monitoring.getAttachedFile({ organizationId: orgId, appId, id: file.id }),
    onSuccess: (d) => save(d.data, d.name),
  });
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-sm">
      <div className="min-w-0">
        <p className="font-mono text-[13px] break-all">{file.name}</p>
        <p className="text-muted-foreground">
          {file.contentType} · {formatBytes(file.size)}
          {file.state === "ready" ? null : ` · ${fileStateText[file.state] ?? fileStateText.deleted}`}
        </p>
        {get.isError ? (
          <p role="alert" className="text-destructive">
            The file couldn&apos;t be downloaded. Try again.
          </p>
        ) : null}
      </div>
      {file.state === "ready" ? (
        <button type="button" className={buttonClass.secondary} disabled={get.isPending} onClick={() => get.mutate()} aria-label={`Download ${file.name}`}>
          <Download aria-hidden className="size-4" />
          {get.isPending ? "Downloading…" : "Download"}
        </button>
      ) : null}
    </li>
  );
}

/** Files the app attached to the error (ADR-0051 §3), offered as downloads on sensitive reads. */
export function AttachedFiles({ orgId, appId, event }: { orgId: string; appId: string; event: IssueEvent }) {
  if (event.files.length === 0) return null;
  return (
    <SectionCard id="files" title="Attachments" meta={`${event.files.length} ${event.files.length === 1 ? "file" : "files"}`}>
      <ul className="divide-y">
        {event.files.map((f) => (
          <FileRow key={f.id} orgId={orgId} appId={appId} file={f} />
        ))}
      </ul>
    </SectionCard>
  );
}
