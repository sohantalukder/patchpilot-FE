"use client";

import { useState } from "react";

import { buttonClass } from "../../buttons";

type Props = { email: string; link: string; onDone: () => void };

/** Shows a new invitation link once. Leaving or pressing Done discards it; the API keeps only its hash. */
export function InvitationLink({ email, link, onDone }: Props) {
  const [copied, setCopied] = useState<"yes" | "failed">();

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <div className="rounded-lg border border-success bg-card p-6">
      <p className="font-medium">Invitation created for {email}.</p>
      <p className="mt-1 max-w-prose text-sm leading-6 text-muted-foreground">
        Copy this link and send it to them. It&apos;s shown only once, works for 7 days, and only for {email}.
      </p>
      <label htmlFor="invitation-link" className="mt-4 block text-sm font-medium">
        Invitation link
      </label>
      <input
        id="invitation-link"
        readOnly
        value={link}
        onFocus={(e) => e.currentTarget.select()}
        className="mt-2 block min-h-11 w-full rounded-md border border-border bg-background px-3 font-mono text-sm"
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => void copy()} className={buttonClass.primary}>
          Copy link
        </button>
        <button type="button" onClick={onDone} className={buttonClass.secondary}>
          Done
        </button>
        <p role="status" className="text-sm text-muted-foreground">
          {copied === "yes" ? "Copied." : copied === "failed" ? "Couldn't copy. Select the link and copy it." : ""}
        </p>
      </div>
    </div>
  );
}
