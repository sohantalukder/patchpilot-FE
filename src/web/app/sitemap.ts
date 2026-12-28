import type { MetadataRoute } from "next";

import { publicRoutes } from "./public-routes";
import { siteUrl } from "./site";

/** /sitemap.xml: every public page, home first. */
export default function sitemap(): MetadataRoute.Sitemap {
  return publicRoutes.map((path) => ({
    url: `${siteUrl}${path === "/" ? "" : path}`,
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : path.startsWith("/compare") || path === "/docs" || path === "/docs/get-started" ? 0.8 : 0.6,
  }));
}
