import type { PickedFile } from "@patchpilot/ui/file-picker";
import { useState } from "react";

import type { QueuedFile } from "./attachments";
import { checkPick } from "./ticket-rules";

/** The files chosen for one message (or any upload), checked as they are picked by `check`, with each one's upload state. */
export function useFileQueue(check: typeof checkPick = checkPick) {
  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [error, setError] = useState<string>();
  return {
    files,
    error,
    pick(picked: File[]) {
      const { keep, error } = check(files.filter((f) => f.state !== "failed").length, picked);
      setError(error);
      setFiles((cur) => [...cur, ...keep.map((file) => ({ key: crypto.randomUUID(), name: file.name, size: file.size, state: "queued" as const, file }))]);
    },
    remove: (key: string) => setFiles((cur) => cur.filter((f) => f.key !== key)),
    report: (key: string, state: PickedFile["state"], note?: string) => setFiles((cur) => cur.map((f) => (f.key === key ? { ...f, state, note } : f))),
    clear() {
      setFiles([]);
      setError(undefined);
    },
  };
}
