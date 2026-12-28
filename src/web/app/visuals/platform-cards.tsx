import { Check, Minus } from "lucide-react";

import { delay } from "../motion";
import { CapabilityChips } from "./capability-chips";
import { platforms } from "./platform-data";

const link = "font-medium text-brand-text underline decoration-brand-text/40 underline-offset-4 hover:decoration-brand-text";

/** One card per framework: its mark, status as an icon and a word, what it can receive as chips, and its docs. */
export function PlatformCards() {
  return (
    <div>
      <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm leading-6 text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Check aria-hidden className="size-4 text-info" strokeWidth={2.5} />
          Included
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Minus aria-hidden className="size-4 text-neutral" strokeWidth={2.5} />
          Not included
        </span>
      </p>
      <ul className="mt-4 grid list-none gap-4 pl-0 sm:grid-cols-2 lg:grid-cols-3">
        {platforms.map((p, i) => {
          const none = p.gets.length === 0;
          return (
            <li
              key={p.id}
              className={`fade-up flex flex-col rounded-xl border bg-card p-5 ${none ? "border-dashed" : ""}`}
              style={delay(i * 60)}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden
                  className={`grid size-11 shrink-0 place-items-center rounded-lg ${none ? "bg-neutral-soft text-neutral" : "bg-info-soft text-info"}`}
                >
                  <p.Mark className="size-6" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold leading-6 text-pretty">{p.name}</h3>
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <p.status.Icon aria-hidden className="size-3.5 shrink-0" strokeWidth={2.25} />
                    {p.status.word}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-pretty text-muted-foreground">{p.scope}</p>
              <div className="mt-4">
                <CapabilityChips gets={p.gets} label={`What ${p.name} can receive`} />
              </div>
              <p className="mt-auto pt-5 text-sm">
                <a href={p.docs.href} className={link}>
                  {p.docs.label}
                </a>
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
