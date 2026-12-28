import type { ReactNode } from "react";

/** The top of a compare page: an eyebrow, the page's only h1 and a short summary. */
export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <header className="max-w-3xl">
      <p className="text-sm font-medium text-info">{eyebrow}</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{title}</h1>
      <div className="mt-6 space-y-4 text-lg leading-8 text-pretty text-muted-foreground">{children}</div>
    </header>
  );
}
