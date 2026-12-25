import { CircleAlert, CircleCheck, LoaderCircle, Paperclip, X } from "lucide-react";
import { useId, useRef } from "react";

import { Badge } from "../components/badge";
import { buttonVariants } from "../components/button";

/** Where one picked file is: waiting to be sent, on its way, being checked by the server, attached, or not attached. */
export type FileState = "queued" | "uploading" | "checking" | "attached" | "failed";

export type PickedFile = { key: string; name: string; size: number; state: FileState; note?: string };

type Props = {
  label: string;
  files: PickedFile[];
  /** Called with the files the person chose; the caller checks and keeps them. */
  onPick: (files: File[]) => void;
  onRemove: (key: string) => void;
  /** Passed to the file input, e.g. ".png,.pdf". */
  accept: string;
  /** Shown under the button: what may be attached. */
  hint: string;
  /** Why the last pick was refused; announced. */
  error?: string;
  disabled?: boolean;
};

const stateText: Record<FileState, string> = { queued: "Ready to send", uploading: "Uploading…", checking: "Checking…", attached: "Attached", failed: "Not attached" };

/** Picks files to attach and shows each one's progress; files can be removed until they are sent. */
export function FilePicker({ label, files, onPick, onRemove, accept, hint, error, disabled }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div>
      <input
        ref={input}
        id={id}
        type="file"
        multiple
        accept={accept}
        disabled={disabled}
        aria-describedby={`${id}-note`}
        className="sr-only"
        onChange={(e) => {
          onPick(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      <label htmlFor={id} className={`${buttonVariants({ variant: "outline", size: "sm" })} cursor-pointer ${disabled ? "pointer-events-none opacity-50" : ""}`}>
        <Paperclip aria-hidden />
        {label}
      </label>
      <p id={`${id}-note`} role={error ? "alert" : undefined} className={`mt-1.5 text-xs ${error ? "text-destructive" : "text-muted-foreground"}`}>
        {error ?? hint}
      </p>
      {files.length ? (
        <ul aria-label="Attached files" className="mt-2 divide-y rounded-md border">
          {files.map((f) => (
            <li key={f.key} className="flex items-center gap-2 px-3 py-2 text-sm">
              <StateIcon state={f.state} />
              <span className="min-w-0 truncate">{f.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(f.size)}</span>
              <Badge variant={f.state === "failed" ? "destructive" : f.state === "attached" ? "success" : "secondary"} className="ml-auto shrink-0">
                {stateText[f.state]}
              </Badge>
              {f.state === "queued" ? (
                <button
                  type="button"
                  onClick={() => onRemove(f.key)}
                  aria-label={`Remove ${f.name}`}
                  className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <X aria-hidden className="size-4" />
                </button>
              ) : null}
              {f.note ? <span className="sr-only">{f.note}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {files.some((f) => f.state === "failed" && f.note) ? (
        <ul className="mt-1.5 space-y-0.5 text-xs text-destructive">
          {files
            .filter((f) => f.state === "failed" && f.note)
            .map((f) => (
              <li key={f.key}>
                {f.name}: {f.note}
              </li>
            ))}
        </ul>
      ) : null}
    </div>
  );
}

function StateIcon({ state }: { state: FileState }) {
  if (state === "uploading" || state === "checking") return <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none" />;
  if (state === "attached") return <CircleCheck aria-hidden className="size-4 shrink-0 text-success" />;
  if (state === "failed") return <CircleAlert aria-hidden className="size-4 shrink-0 text-destructive" />;
  return <Paperclip aria-hidden className="size-4 shrink-0 text-muted-foreground" />;
}

/** 1536 → "1.5 KB". */
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace(/\.0$/, "")} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace(/\.0$/, "")} MB`;
}
