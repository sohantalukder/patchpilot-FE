import type { ReactNode } from "react";

type Props = { id: string; title: string; children: ReactNode; plain?: boolean };

/**
 * One section of a docs page. The `id` is the anchor other pages and the console link to, and the heading carries a
 * link to it so readers can copy the address. `plain` skips the prose styles, for sections that lay out their own
 * lists and grids.
 */
export function DocSection({ id, title, children, plain = false }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="mt-14 scroll-mt-24 first:mt-0">
      <h2 id={`${id}-heading`} className="group text-2xl font-semibold tracking-tight text-balance">
        {title}
        <a
          href={`#${id}`}
          className="ml-2 rounded-sm text-muted-foreground no-underline opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100"
        >
          <span aria-hidden>#</span>
          <span className="sr-only">Link to {title}</span>
        </a>
      </h2>
      <div className={plain ? "mt-5" : "doc-prose"}>{children}</div>
    </section>
  );
}
