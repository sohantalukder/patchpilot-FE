import { Check, Minus } from "lucide-react";

import { type Capability, capabilities } from "./platform-data";

/**
 * Every capability as a chip: included ones are tinted with a check, the rest are dashed with a dash. The list's own
 * label and each chip's hidden "included" or "not included" say the same thing for screen readers.
 */
export function CapabilityChips({ gets, label }: { gets: Capability[]; label: string }) {
  return (
    <ul aria-label={label} className="flex list-none! flex-wrap gap-1.5 pl-0! [&>li]:mt-0!">
      {capabilities.map((c) => {
        const on = gets.includes(c.key);
        const Icon = on ? Check : Minus;
        return (
          <li
            key={c.key}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
              on ? "bg-info-soft text-foreground" : "border border-dashed border-input text-muted-foreground"
            }`}
          >
            <Icon aria-hidden className={`size-3.5 shrink-0 ${on ? "text-info" : "text-neutral"}`} strokeWidth={2.5} />
            {c.label}
            <span className="sr-only">{on ? ", included" : ", not included"}</span>
          </li>
        );
      })}
    </ul>
  );
}
