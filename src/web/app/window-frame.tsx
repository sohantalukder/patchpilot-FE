import type { ReactNode } from "react";

/**
 * The window chrome the site's product illustrations sit in: three window dots and a title. Placeholder content only,
 * so callers hide the frame from assistive tech and describe it in a caption.
 */
export function WindowFrame({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <div className={`overflow-hidden rounded-xl border bg-card text-left text-card-foreground ${className}`}>
      <div className="flex items-center gap-2 border-b bg-muted/60 px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span className="size-2.5 rounded-full bg-[#febc2e]" />
        <span className="size-2.5 rounded-full bg-[#28c840]" />
        <span className="mx-auto truncate rounded-md border bg-background px-3 py-0.5 text-xs text-muted-foreground">{title}</span>
        <span aria-hidden className="w-12" />
      </div>
      {children}
    </div>
  );
}
