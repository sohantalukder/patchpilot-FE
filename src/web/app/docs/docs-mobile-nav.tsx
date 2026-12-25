"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { docGroups, docPages } from "./nav";

/**
 * Phones and tablets: a disclosure naming the current page that opens the full page list. Keyed by the path, so it
 * closes again after a link is followed.
 */
export function DocsMobileNav() {
  const pathname = usePathname();
  const current = docPages.find((p) => p.href === pathname);
  return (
    <details key={pathname} className="group mb-8 rounded-xl border bg-card shadow-xs">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 text-sm [&::-webkit-details-marker]:hidden">
        <span>
          <span className="text-muted-foreground">Docs</span>
          {current ? <span className="font-medium"> / {current.title}</span> : null}
        </span>
        <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform duration-150 group-open:rotate-180" />
      </summary>
      <nav aria-label="Documentation pages" className="border-t px-2 py-3">
        {docGroups.map((g) => (
          <div key={g.title} className="mt-3 first:mt-0">
            <p className="px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{g.title}</p>
            <ul className="mt-1 text-sm">
              {g.pages.map((p) => (
                <li key={p.href}>
                  <Link
                    href={p.href}
                    aria-current={p.href === pathname ? "page" : undefined}
                    className="flex min-h-11 items-center rounded-md px-2 hover:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                  >
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </details>
  );
}
