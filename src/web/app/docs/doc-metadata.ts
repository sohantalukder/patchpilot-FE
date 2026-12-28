import type { Metadata } from "next";

import { docNeighbors } from "./nav";

/**
 * Metadata for a docs page from its nav entry: the title (the root layout adds "· PatchPilot"), a description
 * (the nav summary unless the page gives a longer one) and its canonical address.
 */
export function docMetadata(href: string, description?: string): Metadata {
  const { page } = docNeighbors(href);
  const text = description ?? page.summary;
  return {
    title: `${page.title} · Docs`,
    description: text,
    alternates: { canonical: href },
    openGraph: { title: `${page.title} · PatchPilot docs`, description: text, url: href, type: "article" },
  };
}
