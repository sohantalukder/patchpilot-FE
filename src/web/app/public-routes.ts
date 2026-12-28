import { docPages } from "./docs/nav";

/** Marketing pages outside the docs, for the sitemap. */
export const marketingRoutes = [
  "/",
  "/compare",
  "/compare/expo-updates",
  "/compare/codepush",
  "/compare/flutter",
  "/compare/feature-flags",
  "/compare/store-releases",
  "/support",
];

/** Every page the sitemap lists, in order. */
export const publicRoutes = [...marketingRoutes, ...docPages.map((p) => p.href)];
