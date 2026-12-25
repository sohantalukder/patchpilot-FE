"use client";

import { useState } from "react";

import { buttonVariants } from "../components/button";

type Props = {
  /** First-step label, e.g. "Remove". */
  label: string;
  /** Second-step label naming the consequence, e.g. "Remove Ana". */
  confirmLabel: string;
  onConfirm: () => void;
  pending?: boolean;
  /** "sm" for inline use beside a badge or in a dense row. */
  size?: "default" | "sm";
};

/** Two-step destructive action: the first press asks, the second acts, Cancel backs out. */
export function ConfirmButton({ label, confirmLabel, onConfirm, pending = false, size = "default" }: Props) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} disabled={pending} className={buttonVariants({ variant: "outline", size })}>
        {pending ? "Working…" : label}
      </button>
    );
  }
  return (
    <span className="inline-flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
        className={buttonVariants({ variant: "destructive-outline", size })}
      >
        {confirmLabel}
      </button>
      <button type="button" onClick={() => setAsking(false)} className={buttonVariants({ variant: "outline", size })}>
        Cancel
      </button>
    </span>
  );
}
