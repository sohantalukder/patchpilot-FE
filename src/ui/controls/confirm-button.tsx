"use client";

import { useState } from "react";

import { buttonClass } from "./buttons";

type Props = {
  /** First-step label, e.g. "Remove". */
  label: string;
  /** Second-step label naming the consequence, e.g. "Remove Ana". */
  confirmLabel: string;
  onConfirm: () => void;
  pending?: boolean;
};

/** Two-step destructive action: the first press asks, the second acts, Cancel backs out. */
export function ConfirmButton({ label, confirmLabel, onConfirm, pending = false }: Props) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} disabled={pending} className={buttonClass.secondary}>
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
        className={buttonClass.danger}
      >
        {confirmLabel}
      </button>
      <button type="button" onClick={() => setAsking(false)} className={buttonClass.secondary}>
        Cancel
      </button>
    </span>
  );
}
