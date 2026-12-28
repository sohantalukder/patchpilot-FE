"use client";

import { type KeyboardEvent, type ReactNode, useRef, useState, useSyncExternalStore } from "react";

export type PlatformTab = { id: string; label: string; icon: ReactNode; content: ReactNode };

const noop = () => () => {};
const onHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

/**
 * Tabs over server-rendered panels. Before hydration, or without JavaScript, there is no tab list and every panel
 * shows, so all the content is in the HTML. Once hydrated, the tabs show one panel at a time; the arrow keys, Home and
 * End move between tabs, and a link to a panel's id opens that tab.
 */
export function PlatformTabs({ label, tabs }: { label: string; tabs: PlatformTab[] }) {
  const enhanced = useSyncExternalStore(noop, () => true, () => false);
  const fromHash = useSyncExternalStore(onHash, () => window.location.hash.slice(1), () => "");
  const [picked, setPicked] = useState<number | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const hashIndex = tabs.findIndex((t) => t.id === fromHash);
  const active = picked ?? Math.max(hashIndex, 0);

  const go = (i: number) => {
    const n = (i + tabs.length) % tabs.length;
    setPicked(n);
    refs.current[n]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  };

  return (
    <div>
      {enhanced && (
        <div role="tablist" aria-label={label} aria-orientation="horizontal" className="grid grid-cols-2 gap-1 rounded-xl border bg-muted p-1 sm:flex sm:flex-wrap">
          {tabs.map((t, i) => {
            const on = i === active;
            return (
              <button
                key={t.id}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`${t.id}-tab`}
                aria-selected={on}
                aria-controls={t.id}
                tabIndex={on ? 0 : -1}
                onClick={() => setPicked(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={`flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm leading-5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                  on ? "border-border bg-card text-foreground" : "border-transparent text-muted-foreground hover:bg-card/60 hover:text-foreground"
                }`}
              >
                <span aria-hidden className={`shrink-0 [&>svg]:size-4 ${on ? "text-info" : ""}`}>
                  {t.icon}
                </span>
                {t.label}
              </button>
            );
          })}
        </div>
      )}
      {tabs.map((t, i) => (
        <div
          key={t.id}
          id={t.id}
          role={enhanced ? "tabpanel" : undefined}
          aria-labelledby={enhanced ? `${t.id}-tab` : undefined}
          tabIndex={enhanced ? 0 : undefined}
          hidden={enhanced && i !== active}
          className="mt-6 scroll-mt-24 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          {t.content}
        </div>
      ))}
    </div>
  );
}
