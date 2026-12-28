import type { ReactNode } from "react";

/** A short aside in a docs page, for state the reader must know about, such as a limit or a step that is easy to miss. */
export function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="mt-6 rounded-xl border border-l-4 border-l-warning bg-card p-4 text-sm leading-6 shadow-xs sm:p-5">
      <p className="font-medium text-foreground">{title}</p>
      <div className="mt-1 text-muted-foreground [&_code]:text-foreground">{children}</div>
    </aside>
  );
}
