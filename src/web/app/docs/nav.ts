/** One docs page: where it lives, its title (also its h1) and the one-line summary under the title. */
export type DocLink = { href: string; title: string; summary: string };

/** The docs in reading order, grouped for the sidebar. Prev/next links follow this order. */
export const docGroups: { title: string; pages: DocLink[] }[] = [
  {
    title: "Get started",
    pages: [
      { href: "/docs", title: "Overview", summary: "What PatchPilot does, what it does not do, and how the pieces fit together." },
      { href: "/docs/get-started", title: "Get started", summary: "Create an account and an organization, invite your team and make the API token the CLI needs." },
      { href: "/docs/quickstart", title: "Quickstart", summary: "From an empty account to a signed update running on a test device." },
      { href: "/docs/concepts", title: "Concepts", summary: "The words the console, the CLI and these docs use, and what each one means." },
      { href: "/docs/faq", title: "FAQ", summary: "Short answers about store rules, offline devices, cost, data, Expo and Flutter." },
    ],
  },
  {
    title: "Reference",
    pages: [
      { href: "/docs/cli", title: "CLI", summary: "Every patchpilot command and flag in the current build." },
      { href: "/docs/api", title: "API", summary: "The REST API for the CLI and CI, the device delivery protocol, tokens, scopes and rate limits." },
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
    title: "App monitoring",
    pages: [
      { href: "/docs/monitoring", title: "App monitoring", summary: "Logs, errors, crashes, performance and replays from your apps, grouped into issues in the console." },
      { href: "/docs/monitoring/setup", title: "Set up monitoring", summary: "Add the monitor SDK to a React Native, Flutter, Android or iOS app, ask for consent and send a test error." },
      { href: "/docs/monitoring/symbols", title: "Readable stack traces", summary: "Upload source maps, R8 mappings, native symbols and dSYMs, plus commits, packages and build sizes." },
      { href: "/docs/monitoring/issues", title: "Issues and alerts", summary: "How errors become issues, how to triage and search them, and the monitors that alert your team." },
      { href: "/docs/monitoring/performance", title: "Performance and logs", summary: "Traces, app starts, screen loads, HTTP timing, profiles, custom metrics, logs, Explore, dashboards and release health." },
      { href: "/docs/monitoring/replay", title: "Screenshots, replay and feedback", summary: "Masked screenshots and frames with errors, session replay, and feedback from your users." },
      { href: "/docs/monitoring/privacy", title: "Monitoring privacy and retention", summary: "Consent, masking, redaction, scrubbing rules, who can see what, how long data is kept and how to delete it." },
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
      { href: "/docs/ai", title: "AI agents and MCP", summary: "Read status and request deployments from Claude Code, Codex or any MCP client, while people keep signing and approving." },
      { href: "/docs/migrate", title: "Migrate from CodePush or Expo", summary: "Move an app from App Center CodePush or expo-updates to PatchPilot, step by step." },
      { href: "/docs/store-policy", title: "App Store and Google Play rules", summary: "What Apple and Google allow an over-the-air update to change, and what needs a store release." },
      { href: "/docs/troubleshooting", title: "Troubleshooting", summary: "Why an update didn't arrive or didn't stick, and how to find out from the device, the CLI and the console." },
    ],
  },
  {
    title: "Account",
    pages: [
      { href: "/docs/billing", title: "Plans and billing", summary: "Plans, limits, what counts as a healthy activation, and what happens over a limit." },
      { href: "/docs/changelog", title: "Changelog", summary: "SDK and CLI versions, what changed in each, and which are published." },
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
