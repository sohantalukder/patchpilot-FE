import { describe, expect, it } from "vitest";

import { docPages } from "./docs/nav";
import robots from "./robots";
import sitemap from "./sitemap";
import { siteUrl } from "./site";

describe("sitemap and robots", () => {
  it("lists home, the comparison pages and every docs page once, as absolute URLs", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls[0]).toBe(siteUrl);
    expect(urls).toContain(`${siteUrl}/compare`);
    for (const p of docPages) expect(urls).toContain(`${siteUrl}${p.href}`);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("lets crawlers in, keeps them off the API and names the sitemap", () => {
    const r = robots();
    expect(r.rules).toEqual({ userAgent: "*", allow: "/", disallow: "/api/" });
    expect(r.sitemap).toBe(`${siteUrl}/sitemap.xml`);
  });
});
