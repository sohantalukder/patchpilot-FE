"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { docGroups } from "./nav";

/** The docs page list, grouped, with the current page marked. The layout shows it beside the page on wide screens. */
export function DocsSidebar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Documentation">
      {docGroups.map((g) => (
        <div key={g.title} className="mt-8 first:mt-0">
          <p className="px-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">{g.title}</p>
          <ul className="mt-2 space-y-0.5 text-sm">
            {g.pages.map((p) => {
              const current = pathname === p.href;
              return (
                <li key={p.href}>
                  <Link
                    href={p.href}
                    aria-current={current ? "page" : undefined}
                    className={
                      current
                        ? "flex min-h-9 items-center rounded-md bg-muted px-3 font-medium text-foreground"
                        : "flex min-h-9 items-center rounded-md px-3 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                    }
                  >
                    {p.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
