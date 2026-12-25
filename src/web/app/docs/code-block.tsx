"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

type Props = { code: string; label?: string };

/** A dark code block with a copy button. `label` names the language or file, for example "sh" or "MainApplication.kt". */
export function CodeBlock({ code, label = "sh" }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-5 min-w-0 overflow-hidden rounded-xl border bg-zinc-950 text-zinc-100 shadow-xs dark:bg-zinc-900">
      <div className="flex items-center justify-between border-b border-white/10 py-1 pl-4 pr-1">
        <span className="font-mono text-xs text-zinc-400">{label}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs text-zinc-300 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-ring"
        >
          {copied ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6">
        <code>{code}</code>
      </pre>
    </div>
  );
}
