import type { ReactNode } from "react";

import { panelClass } from "./section";

/** One row of a details card: a label and its value. */
export type Detail = { label: string; value: ReactNode };

/** A card of label/value rows, for the facts about one record. */
export function DetailList({ title, items }: { title?: string; items: Detail[] }) {
  return (
    <div className={panelClass}>
      {title ? <h2 className="border-b px-5 py-3 text-sm font-semibold">{title}</h2> : null}
      <dl className="divide-y text-sm">
        {items.map((d) => (
          <div key={d.label} className="flex items-start justify-between gap-4 px-5 py-2.5">
            <dt className="shrink-0 text-muted-foreground">{d.label}</dt>
            <dd className="min-w-0 text-right break-words">{d.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
