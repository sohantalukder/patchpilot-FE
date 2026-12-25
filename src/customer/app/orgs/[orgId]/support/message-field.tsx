import { Label } from "@patchpilot/ui/components/label";
import { useId } from "react";

import { maxBody } from "./ticket-rules";

/** A labelled multi-line message box with the length limit the API enforces. */
export function MessageField({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        required
        maxLength={maxBody}
        rows={6}
        className="mt-2 block w-full max-w-2xl rounded-md border bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
      />
    </div>
  );
}
