import type { PickedFile } from "@patchpilot/ui/file-picker";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { sha256Hex, type QueuedFile } from "../../../support/attachments";

/** What a data resource may be (data-protocol-v1.md, Resources); the API and the worker check again. */
const types: Record<string, string> = {
  json: "application/json",
  txt: "text/plain",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
};
export const maxResourceBytes = 10 * 1024 * 1024;

export const resourceAccept = Object.keys(types)
  .map((e) => `.${e}`)
  .join(",");

export const resourceHint = "JSON, text, PNG, JPEG, WebP or SVG; up to 10 MB each. Never put secrets in resources.";

export function resourceTypeOf(name: string): string | undefined {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? types[name.slice(dot + 1).toLowerCase()] : undefined;
}

/** Splits a pick into files to upload and the reason any were refused. */
export function checkResourcePick(_chosen: number, picked: File[]): { keep: File[]; error?: string } {
  const keep: File[] = [];
  const refused: string[] = [];
  for (const f of picked) {
    if (!resourceTypeOf(f.name)) refused.push(`${f.name} isn't JSON, text, PNG, JPEG, WebP or SVG`);
    else if (f.size === 0 || f.size > maxResourceBytes) refused.push(`${f.name} is ${f.size === 0 ? "empty" : "over 10 MB"}`);
    else keep.push(f);
  }
  return { keep, error: refused.length ? `Not added: ${refused.join("; ")}.` : undefined };
}

/**
 * Uploads resources one after another, the way ticket attachments go: declare (CreateResourceUpload), PUT the bytes
 * to the presigned URL, then hand them to the worker's check (CompleteResourceUpload). Bytes the app already has
 * verified need no upload. A failure stops only that file.
 */
export async function uploadResources(orgId: string, appId: string, files: QueuedFile[], report: (key: string, state: PickedFile["state"], note?: string) => void) {
  for (const f of files) {
    report(f.key, "uploading");
    try {
      const declared = await api.data.createResourceUpload({
        organizationId: orgId,
        appId,
        fileName: f.name,
        contentType: resourceTypeOf(f.name) ?? "",
        sha256: await sha256Hex(f.file),
        sizeBytes: BigInt(f.size),
      });
      if (!declared.upload) {
        report(f.key, "attached", "already uploaded");
        continue;
      }
      const headers = Object.fromEntries(Object.entries(declared.upload.headers).filter(([k]) => k.toLowerCase() !== "content-length"));
      const put = await fetch(declared.upload.url, { method: "PUT", body: f.file, headers });
      if (!put.ok) throw new Error(`upload refused (${put.status})`);
      await api.data.completeResourceUpload({ organizationId: orgId, appId, resourceId: declared.resource?.id ?? "" });
      report(f.key, "checking");
    } catch (err) {
      report(f.key, "failed", err instanceof Error && err.message.startsWith("upload refused") ? "the upload didn't go through; try again" : actionErrorMessage(err));
    }
  }
}
