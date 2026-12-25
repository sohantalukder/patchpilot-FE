import { useId } from "react";

import { Label } from "../components/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/select";
import { cn } from "../lib/utils";

export type SelectOption = { value: string; label: string };

type Props = {
  /** Visible label, or the accessible name only when `hideLabel` is set (e.g. inside a table row). */
  label: string;
  hideLabel?: boolean;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  hint?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
};

/** Labelled shadcn select that lines up with TextField: same label, spacing and 36px control height. */
export function SelectField({ label, hideLabel = false, value, onValueChange, options, hint, disabled, className, triggerClassName }: Props) {
  const id = useId();
  return (
    <div className={className}>
      <Label htmlFor={id} className={cn(hideLabel && "sr-only")}>
        {label}
      </Label>
      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger id={id} aria-describedby={hint ? `${id}-note` : undefined} className={cn("w-full", !hideLabel && "mt-2", triggerClassName)}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-72">
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint ? (
        <p id={`${id}-note`} className="mt-1.5 text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
