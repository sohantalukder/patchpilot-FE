import type { MetadataRoute } from "next";

import { siteUrl } from "./site";

/** /robots.txt: crawl everything except the error-report endpoint, and find the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${siteUrl}/sitemap.xml` };
}
