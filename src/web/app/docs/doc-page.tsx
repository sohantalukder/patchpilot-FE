import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { JsonLd } from "../json-ld";
import { siteUrl } from "../site";
import { docNeighbors } from "./nav";

/**
 * A docs page: the page title as its only h1, the summary, the body, then links to the previous and
 * next page. Title and summary come from the nav, so the sidebar and the page always agree. Adds breadcrumb structured data.
 * `header` replaces the title and summary for a page that opens with its own h1, such as the docs home.
 */
export function DocPage({ href, header, children }: { href: string; header?: ReactNode; children: ReactNode }) {
  const { page, prev, next } = docNeighbors(href);
  const crumbs = [
    { name: "Docs", path: "/docs" },
    ...(href === "/docs" ? [] : [{ name: page.title, path: href }]),
  ];
  return (
    <article>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${siteUrl}${c.path}` })),
        }}
      />
      {header ?? (
        <>
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{page.title}</h1>
          <p className="mt-4 max-w-[36em] text-lg leading-8 text-pretty text-muted-foreground">{page.summary}</p>
        </>
      )}
      <div className="mt-12">{children}</div>
      <nav aria-label="Previous and next page" className="mt-16 grid gap-3 border-t pt-8 sm:grid-cols-2">
        {prev ? (
          <Link href={prev.href} className="group rounded-xl border p-4 transition-colors duration-150 hover:bg-muted">
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <ArrowLeft aria-hidden className="size-3" /> Previous<span className="sr-only">:</span>
            </span>
            <span className="mt-1 block font-medium">{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={next.href} className="group rounded-xl border p-4 text-right transition-colors duration-150 hover:bg-muted">
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              Next<span className="sr-only">:</span> <ArrowRight aria-hidden className="size-3" />
            </span>
            <span className="mt-1 block font-medium">{next.title}</span>
          </Link>
        ) : null}
      </nav>
    </article>
  );
}
