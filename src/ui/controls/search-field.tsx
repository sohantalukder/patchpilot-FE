"use client";

import { Search } from "lucide-react";

/**
 * A list's search box: an always-present label for screen readers, a magnifier, and the browser's clear button.
 * Compact by default; put it in the list's Section `action` slot so it sits right of the heading.
 */
export function SearchField({ label, value, onChange, className = "w-full sm:w-64", placeholder, inputClassName = "h-8 text-[13px]" }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  /** Shorter visible hint when the label is long; the label stays the accessible name. */
  placeholder?: string;
  /** Height and text size, to line up with the controls beside it. */
  inputClassName?: string;
}) {
  return (
    <label className={`relative block ${className}`}>
      <span className="sr-only">{label}</span>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={value}
        maxLength={100}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? label}
        className={`${inputClassName} w-full rounded-md border bg-background pr-3 pl-9 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50`}
      />
    </label>
  );
}
