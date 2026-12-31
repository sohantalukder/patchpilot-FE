import { useId } from "react";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/select";
import { cn } from "../lib/utils";

/** One choice; an empty value ("any", "nobody") is allowed. */
export type MenuOption = { value: string; label: string; disabled?: boolean };

/** Radix reserves the empty string, so an empty option travels as this. */
const empty = "\u0000empty";

type Props = {
  /** Accessible name; shown above the control (stacked), beside it (inline) or not at all (hidden). */
  label: string;
  labelStyle?: "stacked" | "inline" | "hidden";
  value: string;
  onValueChange: (value: string) => void;
  options: MenuOption[];
  /** Shown when the value matches no option, such as "Assign to…" for a selection. */
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
};

/**
 * The console's compact select for filter bars, toolbars and table rows: the shadcn Select (same trigger, chevron and
 * menu as SelectField) with a small label above or beside it. Use SelectField in forms.
 */
export function MenuSelect({ label, labelStyle = "stacked", value, onValueChange, options, placeholder, disabled, className, triggerClassName }: Props) {
  const id = useId();
  const known = options.some((o) => o.value === value);
  return (
    <div
      className={cn(
        labelStyle === "stacked" && "grid gap-1",
        labelStyle === "inline" && "flex items-center gap-2",
        className,
      )}
    >
      <span
        id={`${id}-label`}
        className={cn(
          labelStyle === "stacked" && "text-xs font-medium text-muted-foreground",
          labelStyle === "inline" && "text-sm text-muted-foreground",
          labelStyle === "hidden" && "sr-only",
        )}
      >
        {label}
      </span>
      <Select value={known ? value || empty : ""} onValueChange={(v) => onValueChange(v === empty ? "" : v)} disabled={disabled}>
        <SelectTrigger aria-labelledby={`${id}-label`} className={cn("min-w-32 bg-background", triggerClassName)}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-72">
          {options.map((o) => (
            <SelectItem key={o.value || empty} value={o.value || empty} disabled={o.disabled}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
