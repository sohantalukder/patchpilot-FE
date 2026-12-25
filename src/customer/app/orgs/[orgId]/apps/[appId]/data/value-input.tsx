"use client";

import { Label } from "@patchpilot/ui/components/label";
import { SelectField } from "@patchpilot/ui/select-field";
import { TextField } from "@patchpilot/ui/text-field";
import { useId } from "react";

import type { ValueType } from "./value-rules";

type Props = {
  label: string;
  type: ValueType;
  value: string;
  onChange: (text: string) => void;
  /** The allowed values as text, for keys with an enum: shown as a select. */
  options?: string[];
  hint?: string;
  error?: string;
  className?: string;
};

/** One typed value: a select for booleans and enums, a JSON box for json, else a text field. */
export function ValueInput({ label, type, value, onChange, options, hint, error, className }: Props) {
  const id = useId();
  if (type === "bool" || options) {
    const choices = type === "bool" ? ["true", "false"] : options!;
    return (
      <div className={className}>
        <SelectField label={label} value={value} onValueChange={onChange} options={choices.map((c) => ({ value: c, label: c }))} hint={hint} triggerClassName="max-w-md" />
        {error ? <p className="mt-1.5 text-sm text-destructive">{error}</p> : null}
      </div>
    );
  }
  if (type === "json") {
    const note = error ?? hint;
    return (
      <div className={className}>
        <Label htmlFor={id}>{label}</Label>
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className="mt-2 block w-full max-w-2xl rounded-md border bg-background px-3 py-2 font-mono text-[13px] shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive"
        />
        {note ? (
          <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}>
            {note}
          </p>
        ) : null}
      </div>
    );
  }
  return (
    <TextField
      className={className}
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      inputMode={type === "int" ? "numeric" : type === "double" ? "decimal" : undefined}
      autoComplete="off"
      spellCheck={type === "string" ? undefined : false}
      hint={hint}
      error={error}
    />
  );
}
