/** One docs page: where it lives, its title (also its h1) and the one-line summary under the title. */
export type DocLink = { href: string; title: string; summary: string };

/** The docs in reading order, grouped for the sidebar. Prev/next links follow this order. */
export const docGroups: { title: string; pages: DocLink[] }[] = [
  {
    title: "Get started",
    pages: [
      { href: "/docs", title: "Overview", summary: "What PatchPilot does, what it does not do, and how the pieces fit together." },
      { href: "/docs/quickstart", title: "Quickstart", summary: "From an empty account to a signed update running on a test device." },
      { href: "/docs/concepts", title: "Concepts", summary: "The words the console, the CLI and these docs use, and what each one means." },
    ],
  },
  {
    title: "Reference",
    pages: [
      { href: "/docs/cli", title: "CLI", summary: "Every patchpilot command and flag in the current build." },
      { href: "/docs/react-native-sdk", title: "React Native SDK", summary: "Native setup, the JavaScript API, health checks, fallback and telemetry." },
      { href: "/docs/sdk/kotlin", title: "Kotlin SDK", summary: "Signed config, flags and resources in an Android or JVM app." },
      { href: "/docs/sdk/swift", title: "Swift SDK", summary: "Signed config, flags and resources in a native iOS app." },
      { href: "/docs/sdk/kmp", title: "Kotlin Multiplatform SDK", summary: "The Kotlin data SDK from shared code, on Android and iOS." },
      { href: "/docs/sdk/flutter", title: "Flutter SDK", summary: "Signed config, flags and resources in a Flutter app, through the native SDKs." },
      {
        href: "/docs/sdk/react-native-data",
        title: "React Native data SDK",
        summary: "Signed config, flags and resources in a bare React Native app, through the native SDKs.",
      },
    ],
  },
  {
    title: "Guides",
    pages: [
      { href: "/docs/signing", title: "Signing and keys", summary: "The keys you hold, how they chain from a root, and how to rotate them." },
      { href: "/docs/rollouts", title: "Rollouts and health", summary: "Channels, approvals, signed steps, guardrails and the release health numbers." },
      { href: "/docs/data", title: "Remote config and flags", summary: "Schemas, signed revisions, feature flags and resource files, and how to roll them out." },
      { href: "/docs/store-releases", title: "Store releases", summary: "Upload, promote and roll out store builds on Google Play and App Store Connect, with production approvals." },
      { href: "/docs/ci", title: "GitHub Actions", summary: "Ship updates from CI with least-scope tokens and your keys in protected environments." },
      { href: "/docs/webhooks", title: "Webhooks", summary: "Signed alerts to your own HTTPS endpoint for deployments, guardrails and quota." },
    ],
  },
  {
    title: "Account",
    pages: [
      { href: "/docs/billing", title: "Plans and billing", summary: "Plans, limits, what counts as a healthy activation, and what happens over a limit." },
      { href: "/docs/support", title: "Support", summary: "Where to ask questions and report problems." },
      {
        href: "/docs/security",
        title: "Report a vulnerability",
        summary: "How to report a security problem, what is in scope, and what happens after you report.",
      },
    ],
  },
];

/** Every docs page in reading order. */
export const docPages = docGroups.flatMap((g) => g.pages);

/** The page at `href` with the pages before and after it in reading order. Throws for an unknown page. */
export function docNeighbors(href: string) {
  const i = docPages.findIndex((p) => p.href === href);
  const page = docPages[i];
  if (!page) throw new Error(`unknown docs page ${href}`);
  return { page, prev: docPages[i - 1], next: docPages[i + 1] };
}
