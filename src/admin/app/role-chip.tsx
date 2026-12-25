"use client";

import { buttonVariants } from "@patchpilot/ui/components/button";
import { cn } from "@patchpilot/ui/lib/utils";
import { X } from "lucide-react";
import { useState } from "react";

type Props = {
  label: string;
  /** Omit to show the role without a way to revoke it (your own account). */
  onRevoke?: () => void;
  pending?: boolean;
};

const chip = "inline-flex h-7 items-center gap-1 rounded-md border text-xs font-medium";

/** A staff role as a chip. Its × asks first; the second step names the role, so a stray click never revokes. */
export function RoleChip({ label, onRevoke, pending = false }: Props) {
  const [asking, setAsking] = useState(false);
  if (!onRevoke) return <span className={cn(chip, "bg-muted px-2.5 text-muted-foreground")}>{label}</span>;
  if (asking) {
    return (
      <span className={cn(chip, "border-destructive/40 bg-destructive/10 py-0.5 pr-0.5 pl-2.5")}>
        <span>Revoke {label}?</span>
        <button
          type="button"
          onClick={() => {
            setAsking(false);
            onRevoke();
          }}
          className={buttonVariants({ variant: "destructive", size: "xs" })}
        >
          Revoke
        </button>
        <button type="button" onClick={() => setAsking(false)} className={buttonVariants({ variant: "ghost", size: "xs" })}>
          Cancel
        </button>
      </span>
    );
  }
  return (
    <span className={cn(chip, "bg-muted pr-0.5 pl-2.5 text-muted-foreground")}>
      {label}
      <button
        type="button"
        aria-label={`Revoke ${label}`}
        onClick={() => setAsking(true)}
        disabled={pending}
        className="grid size-6 place-items-center rounded-sm text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
      >
        <X className="size-3.5" aria-hidden />
      </button>
    </span>
  );
}
