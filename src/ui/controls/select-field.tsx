import { useId } from "react";

import { Label } from "../components/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/select";
import { cn } from "../lib/utils";

export type SelectOption = { value: string; label: string };

/** Radix reserves the empty string, so an empty option ("any") travels as this. */
const empty = "\u0000empty";

type Props = {
  /** Form field name: the value is also posted with the form. */
  name?: string;
  required?: boolean;
  /** Shown when the value matches no option. */
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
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
export function SelectField({ label, hideLabel = false, value, onValueChange, options, hint, disabled, className, triggerClassName, name, required, placeholder, invalid, describedBy }: Props) {
  const id = useId();
  const known = options.some((o) => o.value === value);
  const described = [hint ? `${id}-note` : "", describedBy ?? ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <Label htmlFor={id} className={cn(hideLabel && "sr-only")}>
        {label}
      </Label>
      <Select value={known ? value || empty : ""} onValueChange={(v) => onValueChange(v === empty ? "" : v)} disabled={disabled} name={name} required={required}>
        <SelectTrigger id={id} aria-describedby={described} aria-invalid={invalid || undefined} className={cn("w-full", !hideLabel && "mt-2", triggerClassName)}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-72">
          {options.map((o) => (
            <SelectItem key={o.value || empty} value={o.value || empty}>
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
