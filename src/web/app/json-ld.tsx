/**
 * Structured data for search engines, as a JSON-LD script. React writes script text as is, and `<` is escaped, so page
 * text can never close the script tag.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json">{JSON.stringify(data).replace(/</g, "\\u003c")}</script>;
}
