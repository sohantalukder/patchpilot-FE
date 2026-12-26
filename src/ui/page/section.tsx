import type { ReactNode } from "react";

/** The card surface every panel, list and table sits on. */
export const panelClass = "rounded-xl border bg-card text-card-foreground shadow-xs";

type Props = {
  /** Anchor id; the heading is labelled from it. */
  id: string;
  title: string;
  description?: ReactNode;
  /** Action that belongs to this section, beside its heading. */
  action?: ReactNode;
  children: ReactNode;
};

/** A page section: heading, one-line description and action, then its card or list. */
export function Section({ id, title, description, action, children }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="min-w-0 scroll-mt-32">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`${id}-heading`} className="text-base font-semibold tracking-tight">
            {title}
          </h2>
          {description ? <div className="mt-0.5 max-w-[65ch] text-sm text-muted-foreground">{description}</div> : null}
        </div>
        {action ? <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}
