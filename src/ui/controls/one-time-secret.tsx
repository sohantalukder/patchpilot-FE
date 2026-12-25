"use client";

import { useId, useState, type ReactNode } from "react";

import { buttonClass } from "./buttons";

type Props = {
  /** First line, e.g. "Invitation created for ana@example.com." */
  title: string;
  /** How to use the value and that it is shown once. */
  children: ReactNode;
  /** Label of the value field, e.g. "Invitation link". */
  label: string;
  value: string;
  onDone: () => void;
};

/** Shows a secret value once with copy; Done or leaving discards it. The API keeps only a hash. */
export function OneTimeSecret({ title, children, label, value, onDone }: Props) {
  const id = useId();
  const [copied, setCopied] = useState<"yes" | "failed">();

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <div className="rounded-xl border border-success/30 bg-success-soft p-4 sm:p-5">
      <p className="text-sm font-medium">{title}</p>
      <div className="mt-1 max-w-prose text-sm leading-6 text-muted-foreground">{children}</div>
      <label htmlFor={id} className="mt-4 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        readOnly
        value={value}
        onFocus={(e) => e.currentTarget.select()}
        className="mt-2 block h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-sm shadow-xs"
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => void copy()} className={buttonClass.primary}>
          Copy
        </button>
        <button type="button" onClick={onDone} className={buttonClass.secondary}>
          Done
        </button>
        <p role="status" className="text-sm text-muted-foreground">
          {copied === "yes" ? "Copied." : copied === "failed" ? "Couldn't copy. Select the text and copy it." : ""}
        </p>
      </div>
    </div>
  );
}
