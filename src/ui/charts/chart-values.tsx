"use client";

import { useId, useState, type ReactNode } from "react";

/**
 * A chart's full values as a table. Screen readers always reach it; a toggle shows it on screen, so no value depends
 * on hovering. The closed wrapper stays 1px wide, which keeps phone pages from scrolling sideways.
 */
export function ChartValues({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-8 items-center text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        {open ? "Hide values" : "Show values"}
      </button>
      <div
        id={id}
        className={
          open
            ? "mt-1 max-h-80 overflow-auto rounded-md border text-xs tabular-nums [&_caption]:sr-only [&_table]:w-full [&_td]:px-3 [&_td]:py-1.5 [&_th]:px-3 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-medium [&_thead]:sticky [&_thead]:top-0 [&_thead]:bg-card [&_tr]:border-b [&_tr:last-child]:border-b-0"
            : "sr-only"
        }
      >
        {children}
      </div>
    </div>
  );
}
