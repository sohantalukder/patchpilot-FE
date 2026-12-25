import type { PickedFile } from "@patchpilot/ui/file-picker";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { contentTypeOf } from "./ticket-rules";

export type QueuedFile = PickedFile & { file: File };

/** A file's SHA-256 as lowercase hex, which upload intents declare. */
export async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Attaches files to one of the caller's messages, one after another: declare, PUT the bytes to the presigned URL,
 * then hand it to the server's check. Each file's state is reported as it moves; a failure stops only that file.
 */
export async function uploadAll(orgId: string, number: number, messageId: string, files: QueuedFile[], report: (key: string, state: PickedFile["state"], note?: string) => void) {
  for (const f of files) {
    report(f.key, "uploading");
    try {
      const declared = await api.tickets.createAttachmentUpload({
        organizationId: orgId,
        number,
        messageId,
        fileName: f.name,
        sizeBytes: BigInt(f.size),
        contentType: contentTypeOf(f.name) ?? "",
        sha256: await sha256Hex(f.file),
      });
      const headers = Object.fromEntries(Object.entries(declared.upload?.headers ?? {}).filter(([k]) => k.toLowerCase() !== "content-length"));
      const put = await fetch(declared.upload?.url ?? "", { method: "PUT", body: f.file, headers });
      if (!put.ok) throw new Error(`upload refused (${put.status})`);
      await api.tickets.completeAttachment({ organizationId: orgId, number, attachmentId: declared.attachment?.id ?? "" });
      report(f.key, "checking");
    } catch (err) {
      report(f.key, "failed", err instanceof Error && err.message.startsWith("upload refused") ? "the upload didn't go through; try again" : actionErrorMessage(err));
    }
  }
}
