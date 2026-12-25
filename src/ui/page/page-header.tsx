import type { ReactNode } from "react";

type Props = {
  title: ReactNode;
  /** One sentence under the title. */
  description?: ReactNode;
  /** Primary actions for the page, right-aligned on wide screens. */
  actions?: ReactNode;
};

/** Page title block: the h1, one sentence, and the page's primary actions. */
export function PageHeader({ title, description, actions }: Props) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight break-words text-balance">{title}</h1>
        {description ? <div className="mt-1.5 max-w-[65ch] text-sm leading-6 text-muted-foreground">{description}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
