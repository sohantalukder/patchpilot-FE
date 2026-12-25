"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** A CLI command in a mono block with copy. Signing always happens in the CLI, so this is how the console hands off. */
export function CliCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState<"yes" | "failed">();
  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  }
  return (
    <div className="flex w-full min-w-0 items-start gap-1 rounded-lg border bg-muted/60 py-1 pr-1 pl-3 text-left">
      <pre className="min-w-0 flex-1 py-1.5 font-mono text-[13px] leading-5 whitespace-pre-wrap [overflow-wrap:anywhere]">{command}</pre>
      <button
        type="button"
        onClick={() => void copy()}
        className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
      >
        {copied === "yes" ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
        {copied === "yes" ? "Copied" : "Copy"}
      </button>
      <span role="status" className="sr-only">
        {copied === "failed" ? "Couldn't copy. Select the text and copy it." : ""}
      </span>
    </div>
  );
}
