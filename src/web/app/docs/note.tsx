import { Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

const tones = {
  info: { Icon: Info, box: "border-border bg-card", icon: "text-muted-foreground", label: "Note" },
  caution: { Icon: TriangleAlert, box: "border-warning/45 bg-warning/5", icon: "text-warning", label: "Caution" },
};

/**
 * A short aside in a docs page. `info` (the default) is a fact the reader should have handy, such as where to get
 * the CLI; `caution` is a limit or a step that goes wrong if missed, and is the only tone that uses warning colour.
 */
export function Note({ title, tone = "info", children }: { title: string; tone?: keyof typeof tones; children: ReactNode }) {
  const t = tones[tone];
  return (
    <aside className={`mt-6 flex gap-3 rounded-xl border p-4 text-sm leading-6 sm:p-5 ${t.box}`}>
      <t.Icon aria-hidden className={`mt-1 size-4 shrink-0 ${t.icon}`} />
      <div className="min-w-0">
        <p className="font-medium text-foreground">
          <span className="sr-only">{t.label}: </span>
          {title}
        </p>
        <div className="mt-1 max-w-[38em] text-muted-foreground [&_code]:text-foreground">{children}</div>
      </div>
    </aside>
  );
}
