/**
 * The public site's own address, for canonical URLs, the sitemap and link previews. Set NEXT_PUBLIC_SITE_URL at build
 * time (for example https://www.<domain>); without it, links point at the local dev server.
 */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3002").replace(/\/+$/, "");

export const siteName = "PatchPilot";

/** The default description: what the product does, in the words people search with. */
export const siteDescription =
  "Signed over-the-air updates for bare React Native apps, with staged rollouts, approvals and automatic on-device fallback, signed remote config and feature flags for Kotlin, Swift, Kotlin Multiplatform and Flutter, and app monitoring for errors, crashes, logs and performance.";
