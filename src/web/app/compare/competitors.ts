/** The day the vendor facts on the compare pages were last checked against their sources. */
export const checkedOn = "28 December 2026";

/** A link to the vendor page a row's facts come from. */
export type Source = { label: string; href: string };

/** How far a tool covers one capability. `unknown` means the vendor's docs say nothing about it. */
export type Level = "yes" | "partial" | "no" | "unknown";

/** One comparison cell: the level, and a short note with the detail behind it. */
export type Cell = { level: Level; note?: string };

const yes = (note?: string): Cell => ({ level: "yes", note });
const partial = (note: string): Cell => ({ level: "partial", note });
const no = (note?: string): Cell => ({ level: "no", note });
const nd: Cell = { level: "unknown" };
const ndNote = (note: string): Cell => ({ level: "unknown", note });

/** Rows of the over-the-air update matrix on /compare, in display order, each in its group. */
export const otaColumns = [
  { key: "scope", label: "React Native updates", group: "Updates" },
  { key: "signing", label: "Signing with your own key", group: "Trust and keys" },
  { key: "rotation", label: "Key rotation without a new store build", group: "Trust and keys" },
  { key: "agents", label: "AI agent / MCP access", group: "Trust and keys" },
  { key: "rollout", label: "Staged rollout", group: "Rollout safety" },
  { key: "rollback", label: "Automatic rollback", group: "Rollout safety" },
  { key: "expo", label: "Expo apps", group: "Platforms" },
  { key: "hosting", label: "Self-hosting", group: "Hosting" },
] as const;

export type OtaColumn = (typeof otaColumns)[number]["key"];

export type OtaRow = { name: string; values: Record<OtaColumn, Cell>; sources: Source[] };

/** PatchPilot's own row. Its facts come from the docs, so it carries no vendor source. */
export const patchpilotOta: Record<OtaColumn, Cell> = {
  scope: yes("Bare React Native: whole Hermes bytecode bundles and assets."),
  signing: yes("Every plan. Devices verify against a root embedded at build time. The server holds no signing key."),
  rotation: yes("Over the air, through a threshold-signed root chain."),
  agents: yes("Read status and request deployments through patchpilot mcp. No sign, publish, approve or rollback tools."),
  rollout: yes("Signed percentage steps, with approvals on protected channels."),
  rollback: yes("On device when the health check fails. Guardrails pause a rollout on rollback rate."),
  expo: no("Not supported. No Expo dependency."),
  hosting: no("Hosted by PatchPilot. No self-hosting."),
};

export const otaCompetitors: OtaRow[] = [
  {
    name: "Expo EAS Update",
    values: {
      scope: yes("Expo apps, and React Native apps that use expo-updates. A bare app without Expo modules installs them first."),
      signing: partial("Production and Enterprise plans only."),
      rotation: no("A new certificate needs a new runtime version, so a new binary."),
      agents: partial("Expo MCP runs builds, workflows and store submissions. It lists no EAS Update tools."),
      rollout: yes("Manual percentage rollouts."),
      rollback: partial("expo-updates may roll back on the device if an update crashes before its first render. No rollout guardrails documented."),
      expo: yes("Needs expo-updates and Expo modules."),
      hosting: no("Hosted only."),
    },
    sources: [
      { label: "Expo code signing", href: "https://docs.expo.dev/eas-update/code-signing/" },
      { label: "Expo rollouts", href: "https://docs.expo.dev/eas-update/rollouts/" },
      { label: "Expo error recovery", href: "https://docs.expo.dev/eas-update/error-recovery/" },
      { label: "expo-updates in a bare app", href: "https://docs.expo.dev/bare/installing-updates/" },
      { label: "Expo MCP", href: "https://docs.expo.dev/eas/ai/mcp/" },
    ],
  },
  {
    name: "App Center CodePush",
    values: {
      scope: yes("React Native. Retired 31 March 2025."),
      signing: yes("Optional, with your own key pair."),
      rotation: nd,
      agents: nd,
      rollout: nd,
      rollback: nd,
      expo: nd,
      hosting: no("Retired 31 March 2025. The server was open-sourced, then archived."),
    },
    sources: [{ label: "App Center retirement", href: "https://learn.microsoft.com/en-us/appcenter/retirement" }],
  },
  {
    name: "Bitrise CodePush",
    values: {
      scope: yes("Bare React Native and Expo."),
      signing: yes("Every plan, with your own RSA key. The public key goes in Info.plist and strings.xml."),
      rotation: ndNote("One key. No rotation procedure documented."),
      agents: yes("The Bitrise MCP server has CodePush tools that promote and roll back deployments."),
      rollout: yes("Promotion from staging to production, and percentage rollouts."),
      rollback: nd,
      expo: yes("Works with or without Expo."),
      hosting: ndNote("Hosted, with a free tier."),
    },
    sources: [
      { label: "Bitrise code signing", href: "https://docs.bitrise.io/en/release-management/codepush/code-signing-with-codepush" },
      { label: "Bitrise 2026 review", href: "https://bitrise.io/blog/post/bitrise-codepush-2026-year-in-review" },
      { label: "Bitrise MCP tools", href: "https://github.com/bitrise-io/bitrise-mcp/blob/main/docs/tools.md" },
    ],
  },
  {
    name: "Revopush",
    values: {
      scope: yes("React Native, compatible with CodePush."),
      signing: yes("Your own RSA key, made with OpenSSL. The public key goes in Info.plist and strings.xml."),
      rotation: nd,
      agents: ndNote("Agent skills for setup. No MCP server documented."),
      rollout: yes("Rollouts and rollbacks documented."),
      rollback: nd,
      expo: yes("Expo integration with a config plugin."),
      hosting: partial("Self-hosting on the Enterprise plan."),
    },
    sources: [
      { label: "Revopush code signing", href: "https://docs.revopush.org/cli/code-signing" },
      { label: "Revopush with Expo", href: "https://docs.revopush.org/intro/expo" },
      { label: "Revopush pricing", href: "https://revopush.org/pricing.html" },
    ],
  },
  {
    name: "Stallion",
    values: {
      scope: yes("React Native, including patch (diff) updates."),
      signing: yes("Your own key."),
      rotation: nd,
      agents: yes("A read-only MCP server for release analytics."),
      rollout: nd,
      rollback: yes("Crash-aware automatic rollback."),
      expo: nd,
      hosting: partial("Hosted, or an on-prem plan."),
    },
    sources: [
      { label: "Stallion bundle signing", href: "https://stalliontech.io/learn/docs/bundle-signing" },
      { label: "Stallion MCP", href: "https://stalliontech.io/learn/docs/mcp/overview" },
    ],
  },
  {
    name: "Hot Updater",
    values: {
      scope: yes("Bare React Native and Expo."),
      signing: yes("Optional, with your own RSA key. Apps with the public key reject unsigned or wrongly signed bundles."),
      rotation: no("One public key per app. A new key needs a new native release."),
      agents: ndNote("An agent skill for setup. No MCP server documented."),
      rollout: nd,
      rollback: nd,
      expo: yes("Works with or without Expo."),
      hosting: yes("Open source (MIT). You host it with your own storage and database."),
    },
    sources: [
      { label: "Hot Updater on GitHub", href: "https://github.com/gronxb/hot-updater" },
      { label: "Hot Updater bundle signing", href: "https://hot-updater.dev/docs/guides/bundle-signing" },
    ],
  },
  {
    name: "Codemagic Patch",
    values: {
      scope: yes("React Native and Capacitor, with diff updates. Launched July 2026."),
      signing: yes("Optional, with your own RSA key. The public key goes in the native config."),
      rotation: no("An over-the-air update cannot add or change the public key."),
      agents: no("No MCP server. An agent skill drives the CLI."),
      rollout: yes("Percentage rollouts and release gates."),
      rollback: yes("Disables an update automatically past a failure threshold."),
      expo: yes("Bare React Native and Expo, with a prebuild plugin."),
      hosting: yes("Hosted or self-hosted."),
    },
    sources: [
      { label: "Codemagic Patch comparison", href: "https://patch.codemagic.io/docs/introduction/comparison" },
      { label: "Codemagic Patch security", href: "https://patch.codemagic.io/docs/using-patch/security" },
      { label: "Codemagic Patch FAQ", href: "https://patch.codemagic.io/docs/faq" },
    ],
  },
  {
    name: "Shorebird",
    values: {
      scope: no("Flutter code push (Dart). Not React Native."),
      signing: yes("Patch signing with a managed key or your own."),
      rotation: nd,
      agents: yes("A read-only MCP server. It cannot publish, roll back or delete."),
      rollout: yes("Percentage rollouts that can only go up."),
      rollback: yes("Roll a patch back from the CLI or console."),
      expo: no("Not applicable."),
      hosting: no("Hosted only, on every plan."),
    },
    sources: [
      { label: "Shorebird FAQ", href: "https://docs.shorebird.dev/code-push/faq/" },
      { label: "Shorebird rollback", href: "https://docs.shorebird.dev/code-push/rollback/" },
      { label: "Shorebird AI apps", href: "https://docs.shorebird.dev/account/ai-apps/" },
    ],
  },
];

const ota = (name: string) => otaCompetitors.find((r) => r.name === name)!;

/** A tool's row in a multi-tool matrix: a cell for every column, and the vendor pages behind them. */
export type ToolRow<K extends string> = { name: string; values: Record<K, Cell>; sources: Source[] };

/** Rows of the remote config and feature flag matrix, used on /compare and /compare/feature-flags. */
export const flagColumns = [
  { key: "android", label: "Android (Kotlin) SDK", group: "Platforms" },
  { key: "ios", label: "iOS (Swift) SDK", group: "Platforms" },
  { key: "kmp", label: "Kotlin Multiplatform SDK", group: "Platforms" },
  { key: "flutter", label: "Flutter SDK", group: "Platforms" },
  { key: "rn", label: "React Native SDK", group: "Platforms" },
  { key: "signed", label: "Signed payloads checked on the device", group: "Trust" },
  { key: "defaults", label: "Defaults in the app and offline use", group: "Delivery" },
  { key: "targeting", label: "Targeting rules", group: "Delivery" },
  { key: "percentage", label: "Percentage rollouts", group: "Delivery" },
  { key: "experiments", label: "Experiments and analytics", group: "Delivery" },
  { key: "hosting", label: "Self-hosting", group: "Hosting and agents" },
  { key: "agents", label: "AI agent / MCP access", group: "Hosting and agents" },
] as const;

export type FlagColumn = (typeof flagColumns)[number]["key"];

export type FlagRow = ToolRow<FlagColumn>;

const ppMcp = "Read status and request deployments through patchpilot mcp. No sign, publish, approve or rollback tools.";

export const patchpilotFlags: Record<FlagColumn, Cell> = {
  android: yes("Kotlin SDK for Android and the JVM."),
  ios: yes("Swift SDK for iOS."),
  kmp: yes("The Kotlin SDK from shared code, on Android and iOS."),
  flutter: yes("A plugin over the Kotlin and Swift SDKs."),
  rn: yes("The React Native data SDK."),
  signed: yes("You sign every revision and rollout step with your own keys. The SDK checks both against the app's root before it uses a value."),
  defaults: yes("Each build embeds its defaults. Without a signed revision, or after a withdrawal, the app uses them."),
  targeting: partial("Rules on platform, channel, app version and attributes your code passes in. Far less than the others."),
  percentage: yes("Percentage splits inside a flag, and signed rollout steps per channel."),
  experiments: no("No experiment analysis."),
  hosting: no("Hosted by PatchPilot. No self-hosting."),
  agents: yes(ppMcp),
};

export const flagCompetitors: FlagRow[] = [
  {
    name: "Firebase Remote Config",
    values: {
      android: yes(),
      ios: yes("Apple platforms."),
      kmp: nd,
      flutter: yes(),
      rn: ndNote("No React Native SDK in Firebase's own list."),
      signed: ndNote("Firebase says end users can read any parameter, so keep secrets out."),
      defaults: yes("In-app default values."),
      targeting: yes("Conditions on app version, language, Analytics audiences, imported segments and more."),
      percentage: yes("Random percentage conditions, and Rollouts that use parameters as flags."),
      experiments: yes("Through Firebase A/B Testing."),
      hosting: ndNote("A Google-hosted service."),
      agents: yes("The Firebase MCP server can read, publish and roll back templates."),
    },
    sources: [
      { label: "Remote Config overview", href: "https://firebase.google.com/docs/remote-config" },
      { label: "Conditions and parameters", href: "https://firebase.google.com/docs/remote-config/parameters" },
      { label: "Remote Config rollouts", href: "https://firebase.google.com/docs/remote-config/rollouts" },
      { label: "A/B Testing", href: "https://firebase.google.com/docs/ab-testing/abtest-config" },
      { label: "Firebase MCP server", href: "https://firebase.google.com/docs/ai-assistance/mcp-server" },
    ],
  },
  {
    name: "LaunchDarkly",
    values: {
      android: yes(),
      ios: yes(),
      kmp: nd,
      flutter: yes(),
      rn: yes(),
      signed: nd,
      defaults: yes("Offline mode serves the last known values."),
      targeting: yes("Targeting rules, far deeper than PatchPilot's."),
      percentage: yes("Percentage rollouts in any rule, and progressive rollouts over time."),
      experiments: yes("Experimentation on flag variations."),
      hosting: partial("The Relay Proxy runs on your servers but still connects to LaunchDarkly."),
      agents: yes("Hosted and local MCP servers that can create, change and delete flags, within the member's role."),
    },
    sources: [
      { label: "LaunchDarkly SDKs", href: "https://launchdarkly.com/docs/sdk" },
      { label: "Offline mode", href: "https://launchdarkly.com/docs/sdk/features/offline-mode" },
      { label: "Percentage rollouts", href: "https://launchdarkly.com/docs/home/releases/percentage-rollouts" },
      { label: "Relay Proxy", href: "https://launchdarkly.com/docs/sdk/relay-proxy" },
      { label: "LaunchDarkly MCP", href: "https://launchdarkly.com/docs/home/getting-started/mcp-hosted" },
    ],
  },
  {
    name: "ConfigCat",
    values: {
      android: yes("Android (Java) SDK."),
      ios: yes(),
      kmp: yes(),
      flutter: yes("Dart (Flutter) SDK."),
      rn: ndNote("A React SDK is listed; no separate React Native SDK."),
      signed: nd,
      defaults: yes("Default values, an offline mode that reads the cache, and local overrides."),
      targeting: yes("Targeting rules."),
      percentage: yes("Percentage options, sticky across SDKs."),
      experiments: partial("Percentage options for A/B tests. Measuring results needs an analytics tool."),
      hosting: yes("The On-Premise plan runs your own instance."),
      agents: yes("An official MCP server that manages flags."),
    },
    sources: [
      { label: "ConfigCat SDKs", href: "https://configcat.com/docs/sdk-reference/overview/" },
      { label: "Dart (Flutter) SDK", href: "https://configcat.com/docs/sdk-reference/dart/" },
      { label: "Percentage options", href: "https://configcat.com/docs/targeting/percentage-options" },
      { label: "ConfigCat On-Premise", href: "https://configcat.com/on-premise" },
      { label: "ConfigCat MCP", href: "https://configcat.com/docs/advanced/mcp-server/" },
    ],
  },
  {
    name: "Statsig",
    values: {
      android: yes(),
      ios: yes(),
      kmp: nd,
      flutter: yes("Dart (Flutter) SDK."),
      rn: yes(),
      signed: nd,
      defaults: yes("Bootstrap values with no network request, cached evaluations, then defaults."),
      targeting: yes("Gate rules evaluated in order, far deeper than PatchPilot's."),
      percentage: yes("A pass percentage per rule, with stable bucketing."),
      experiments: yes("Experiments with allocation and analysis."),
      hosting: partial("Warehouse Native runs analysis in your own warehouse. Self-hosting the service is not documented."),
      agents: yes("An official MCP server. Writes need write permission."),
    },
    sources: [
      { label: "Statsig SDKs", href: "https://docs.statsig.com/sdks/getting-started" },
      { label: "Initialize and bootstrap", href: "https://docs.statsig.com/client/concepts/initialize" },
      { label: "Gate conditions", href: "https://docs.statsig.com/feature-flags/conditions" },
      { label: "Warehouse Native", href: "https://docs.statsig.com/statsig-warehouse-native/" },
      { label: "Statsig MCP", href: "https://docs.statsig.com/integrations/mcp/overview" },
    ],
  },
];

/** Rows of the Flutter matrix on /compare and /compare/flutter. */
export const flutterColumns = [
  { key: "code", label: "Dart code updates", group: "What can change" },
  { key: "assets", label: "Asset and file updates", group: "What can change" },
  { key: "data", label: "Remote config and flags", group: "What can change" },
  { key: "signed", label: "Signed payloads checked on the device", group: "Trust" },
  { key: "rollout", label: "Percentage rollout", group: "Rollout safety" },
  { key: "approvals", label: "Approvals before a rollout", group: "Rollout safety" },
  { key: "rollback", label: "Rollback", group: "Rollout safety" },
  { key: "defaults", label: "Defaults in the app and offline use", group: "Rollout safety" },
  { key: "experiments", label: "Experiments and analytics", group: "Rollout safety" },
  { key: "hosting", label: "Self-hosting", group: "Hosting and agents" },
  { key: "agents", label: "AI agent / MCP access", group: "Hosting and agents" },
] as const;

export type FlutterColumn = (typeof flutterColumns)[number]["key"];

export const patchpilotFlutter: Record<FlutterColumn, Cell> = {
  code: no("Data only. PatchPilot does not push Dart code."),
  assets: partial("Resource files the app reads through the SDK: JSON, text and images. Not Flutter's own asset bundle."),
  data: yes("Typed config, flags with rules and splits, and resource files."),
  signed: patchpilotFlags.signed,
  rollout: yes("Signed percentage steps per channel."),
  approvals: yes("Protected channels wait for another member's approval."),
  rollback: partial("Pause, resume or withdraw a data deployment. After a withdrawal, devices use the defaults built into the app."),
  defaults: patchpilotFlags.defaults,
  experiments: patchpilotFlags.experiments,
  hosting: patchpilotFlags.hosting,
  agents: yes(ppMcp),
};

const flagRow = (name: string) => flagCompetitors.find((r) => r.name === name)!;

export const flutterCompetitors: ToolRow<FlutterColumn>[] = [
  {
    name: "Shorebird",
    values: {
      code: yes("Dart code, through Shorebird's Flutter fork. Native code needs a store release."),
      assets: yes("Flutter assets from pubspec.yaml, on Flutter 3.50.2 or later."),
      data: ndNote("Code push only. No remote config documented."),
      signed: yes("Patches are signed by default, with a managed key or your own. The updater loads only patches signed with the release's key."),
      rollout: yes("Percentage rollouts that can only go up. Timed steps on Enterprise."),
      approvals: partial("Protected tracks need approval, on Enterprise."),
      rollback: yes("Roll back from the CLI or console. Devices go back to the previous patch or the base release."),
      defaults: ndNote("Not a config tool. The base release is the fallback."),
      experiments: nd,
      hosting: no("Hosted only, on every plan."),
      agents: yes("A read-only MCP server. It cannot publish, roll back or delete."),
    },
    sources: [
      { label: "Shorebird FAQ", href: "https://docs.shorebird.dev/code-push/faq/" },
      { label: "Patch signing", href: "https://docs.shorebird.dev/code-push/guides/patch-signing/" },
      { label: "Percentage rollouts", href: "https://docs.shorebird.dev/code-push/guides/percentage-based-rollouts/" },
      { label: "Tracks", href: "https://docs.shorebird.dev/code-push/tracks/" },
      { label: "Rollback", href: "https://docs.shorebird.dev/code-push/rollback/" },
      { label: "Shorebird AI apps", href: "https://docs.shorebird.dev/account/ai-apps/" },
    ],
  },
  {
    name: "Firebase Remote Config",
    values: {
      code: no("Config values only."),
      assets: ndNote("Parameter values only. No file delivery documented."),
      data: yes("Parameters with conditions, real-time updates and Rollouts."),
      signed: flagRow("Firebase Remote Config").values.signed,
      rollout: flagRow("Firebase Remote Config").values.percentage,
      approvals: nd,
      rollback: yes("Roll back to an earlier template version."),
      defaults: flagRow("Firebase Remote Config").values.defaults,
      experiments: flagRow("Firebase Remote Config").values.experiments,
      hosting: flagRow("Firebase Remote Config").values.hosting,
      agents: flagRow("Firebase Remote Config").values.agents,
    },
    sources: flagRow("Firebase Remote Config").sources,
  },
  {
    name: "ConfigCat",
    values: {
      code: no("Feature flags and settings only."),
      assets: nd,
      data: yes("Feature flags and settings, with a Dart (Flutter) SDK."),
      signed: nd,
      rollout: flagRow("ConfigCat").values.percentage,
      approvals: nd,
      rollback: nd,
      defaults: flagRow("ConfigCat").values.defaults,
      experiments: flagRow("ConfigCat").values.experiments,
      hosting: flagRow("ConfigCat").values.hosting,
      agents: flagRow("ConfigCat").values.agents,
    },
    sources: flagRow("ConfigCat").sources,
  },
];

/** Rows of the store release matrix on /compare and /compare/store-releases. */
export const storeColumns = [
  { key: "play", label: "Google Play staged rollout", group: "Store rollouts" },
  { key: "appstore", label: "App Store phased release", group: "Store rollouts" },
  { key: "approvals", label: "Second-person approval for production", group: "Control" },
  { key: "status", label: "Release status in one dashboard", group: "Control" },
  { key: "prompts", label: "In-app update prompt SDK", group: "In the app" },
  { key: "ci", label: "Runs from CI", group: "Tooling" },
  { key: "agents", label: "AI agent / MCP access", group: "Tooling" },
] as const;

export type StoreColumn = (typeof storeColumns)[number]["key"];

export const patchpilotStore: Record<StoreColumn, Cell> = {
  play: yes("Promote with a percentage, then widen, pause, resume or complete it. Tested against a simulated Play API, not yet the live one."),
  appstore: yes("Submit with Apple's 7-day phased release, then pause or complete it. Tested against a simulated App Store Connect API, not yet the live one."),
  approvals: yes("On by default for every production step. Enforced only when the store key is saved in PatchPilot and kept from members."),
  status: yes("The Store page shows what the CLI reported, or syncs every 30 minutes with a saved key."),
  prompts: yes("SDK calls to check for and start a store update: Play In-App Updates on Android, the App Store page on iOS."),
  ci: yes("The patchpilot store commands run in CI. Exit code 3 means the step waits for approval."),
  agents: yes("patchpilot mcp reads store releases and approval requests. It cannot change them."),
};

export const storeCompetitors: ToolRow<StoreColumn>[] = [
  {
    name: "Fastlane",
    values: {
      play: yes("supply's rollout option, track promotion and halted or in-progress status."),
      appstore: yes("deliver's phased_release option."),
      approvals: nd,
      status: nd,
      prompts: nd,
      ci: yes("A CLI that runs in any CI."),
      agents: nd,
    },
    sources: [
      { label: "upload_to_play_store", href: "https://docs.fastlane.tools/actions/upload_to_play_store/" },
      { label: "upload_to_app_store", href: "https://docs.fastlane.tools/actions/upload_to_app_store/" },
    ],
  },
  {
    name: "Bitrise Release Management",
    values: {
      play: yes("Staged rollout, with a schedule through the API."),
      appstore: yes("Phased release you can pause, continue and complete."),
      approvals: yes("Approval tasks that only the assigned team member can approve."),
      status: yes("Release progress stage by stage."),
      prompts: nd,
      ci: yes("Release candidates come from Bitrise Workflows."),
      agents: yes("The Bitrise MCP server, with toolsets you can narrow."),
    },
    sources: [
      { label: "Release Management concepts", href: "https://docs.bitrise.io/en/release-management/getting-started-with-release-management/release-management-concepts" },
      { label: "Releasing through the API", href: "https://docs.bitrise.io/en/release-management/api/releasing-an-app" },
      { label: "Bitrise MCP", href: "https://docs.bitrise.io/en/bitrise-platform/ai/bitrise-mcp" },
    ],
  },
  {
    name: "Codemagic",
    values: {
      play: yes("rollout_fraction, custom tracks and promotion between tracks."),
      appstore: yes("phased_release and release_type in the publishing config."),
      approvals: nd,
      status: nd,
      prompts: nd,
      ci: yes("Publishing runs at the end of a Codemagic build."),
      agents: ndNote("Community MCP servers only."),
    },
    sources: [
      { label: "App Store Connect publishing", href: "https://docs.codemagic.io/yaml-publishing/app-store-connect/" },
      { label: "Google Play publishing", href: "https://docs.codemagic.io/yaml-publishing/google-play/" },
    ],
  },
  {
    name: "Play Console and App Store Connect",
    values: {
      play: yes("Pick a percentage, raise it by hand, halt and resume."),
      appstore: yes("Over 7 days for users with automatic updates. Pause for up to 30 days in total."),
      approvals: ndNote("Play's managed publishing holds approved changes until you publish. A second-person approval is not documented."),
      status: partial("Each store in its own console."),
      prompts: partial("Play In-App Updates on Android. No App Store equivalent documented."),
      ci: ndNote("Each store has an API; CI wiring is up to you."),
      agents: nd,
    },
    sources: [
      { label: "Play staged rollouts", href: "https://support.google.com/googleplay/android-developer/answer/6346149" },
      { label: "Play managed publishing", href: "https://support.google.com/googleplay/android-developer/answer/9859654" },
      { label: "Play In-App Updates", href: "https://developer.android.com/guide/playcore/in-app-updates" },
      { label: "App Store phased release", href: "https://developer.apple.com/help/app-store-connect/update-your-app/release-a-version-update-in-phases" },
    ],
  },
];

/** One line of a PatchPilot-versus-one-rival matrix. */
export type VersusRow = { feature: string; group: string; patchpilot: Cell; rival: Cell };

const ppAgents = patchpilotOta.agents;

export const expoVersus: VersusRow[] = [
  { feature: "Update format", group: "Updates", patchpilot: yes("Whole Hermes bytecode bundles and assets."), rival: ndNote("Check Expo's docs.") },
  { feature: "Remote config and flags", group: "Updates", patchpilot: yes("Signed, for Kotlin, Swift, Kotlin Multiplatform and Flutter."), rival: nd },
  { feature: "Signing with your own key", group: "Trust and keys", patchpilot: yes("Every plan."), rival: partial("Production and Enterprise plans only.") },
  {
    feature: "Key rotation without a new store build",
    group: "Trust and keys",
    patchpilot: yes("Content, deployment and root keys rotate over the air. A new store build is needed only if you lose a threshold of root keys."),
    rival: no("A new certificate needs a new runtime version, so a new binary."),
  },
  { feature: "AI agent / MCP access", group: "Trust and keys", patchpilot: ppAgents, rival: ota("Expo EAS Update").values.agents },
  { feature: "Staged rollout", group: "Rollout safety", patchpilot: yes("Percentage steps, each one signed."), rival: yes("Manual percentage rollouts.") },
  { feature: "Approvals", group: "Rollout safety", patchpilot: yes("Protected channels need an approver, with a recent two-factor sign-in."), rival: nd },
  {
    feature: "Automatic rollback",
    group: "Rollout safety",
    patchpilot: yes("On device when the health check fails. Guardrails pause a rollout on rollback rate."),
    rival: partial("expo-updates may roll back on the device if an update crashes before its first render. Otherwise you republish. No rollout guardrails documented."),
  },
  { feature: "Bare React Native without Expo modules", group: "Platforms", patchpilot: yes("No Expo dependency."), rival: no("Needs expo-updates, and Expo modules if the app has none yet.") },
  { feature: "Expo apps", group: "Platforms", patchpilot: no("Not supported."), rival: yes("Expo apps, and React Native apps that use expo-updates.") },
  { feature: "Store releases", group: "Platforms", patchpilot: yes("Google Play and App Store Connect status, staged rollout control and production approvals."), rival: nd },
  { feature: "Self-hosting", group: "Hosting", patchpilot: no("Hosted by PatchPilot. No self-hosting."), rival: no("Hosted only.") },
];

export const expoSources: Source[] = [
  { label: "Expo code signing", href: "https://docs.expo.dev/eas-update/code-signing/" },
  { label: "Expo rollouts", href: "https://docs.expo.dev/eas-update/rollouts/" },
  { label: "Expo error recovery", href: "https://docs.expo.dev/eas-update/error-recovery/" },
  { label: "expo-updates in a bare app", href: "https://docs.expo.dev/bare/installing-updates/" },
  { label: "Expo MCP", href: "https://docs.expo.dev/eas/ai/mcp/" },
  { label: "Expo pricing", href: "https://expo.dev/pricing" },
];

export const codepushVersus: VersusRow[] = [
  { feature: "Diff updates", group: "Updates", patchpilot: no("Whole Hermes bytecode bundles and assets."), rival: partial("Stallion ships patch (diff) updates.") },
  {
    feature: "Signing with your own key",
    group: "Trust and keys",
    patchpilot: yes("Every plan."),
    rival: yes("Bitrise CodePush on every plan, with an RSA key. Revopush and Hot Updater use your own RSA key. Stallion documents signing with your own key."),
  },
  {
    feature: "Key rotation without a new store build",
    group: "Trust and keys",
    patchpilot: yes("Over the air, through a threshold-signed root chain."),
    rival: no("Hot Updater needs a new native release for a new key. Bitrise CodePush uses one key and documents no rotation procedure. Not documented for the others."),
  },
  {
    feature: "AI agent / MCP access",
    group: "Trust and keys",
    patchpilot: ppAgents,
    rival: yes("Bitrise's MCP server can promote and roll back CodePush deployments. Stallion's is read-only analytics."),
  },
  {
    feature: "Staged rollout",
    group: "Rollout safety",
    patchpilot: yes("Signed percentage steps, with approvals on protected channels."),
    rival: yes("Bitrise CodePush promotes from staging to production with a percentage. Revopush documents rollouts."),
  },
  {
    feature: "Automatic rollback",
    group: "Rollout safety",
    patchpilot: yes("On device when the health check fails. Guardrails pause a rollout on rollback rate."),
    rival: partial("Stallion rolls back automatically on crashes. Not documented for the others."),
  },
  { feature: "Expo apps", group: "Platforms", patchpilot: no("Bare React Native only."), rival: yes("Bitrise CodePush, Revopush and Hot Updater support Expo.") },
  {
    feature: "Self-hosting",
    group: "Hosting",
    patchpilot: no("Hosted by PatchPilot. No self-hosting."),
    rival: yes("Hot Updater runs on your own storage and database. Revopush self-hosts on Enterprise and Stallion has an on-prem plan. Bitrise is hosted."),
  },
  { feature: "Open source", group: "Hosting", patchpilot: no(), rival: yes("Hot Updater, under MIT. The App Center CodePush server was open-sourced, then archived.") },
];

export const codepushSources: Source[] = [
  { label: "App Center retirement", href: "https://learn.microsoft.com/en-us/appcenter/retirement" },
  { label: "Bitrise code signing", href: "https://docs.bitrise.io/en/release-management/codepush/code-signing-with-codepush" },
  { label: "Bitrise 2026 review", href: "https://bitrise.io/blog/post/bitrise-codepush-2026-year-in-review" },
  { label: "Bitrise MCP tools", href: "https://github.com/bitrise-io/bitrise-mcp/blob/main/docs/tools.md" },
  { label: "Revopush code signing", href: "https://docs.revopush.org/cli/code-signing" },
  { label: "Revopush pricing", href: "https://revopush.org/pricing.html" },
  { label: "Stallion bundle signing", href: "https://stalliontech.io/learn/docs/bundle-signing" },
  { label: "Stallion MCP", href: "https://stalliontech.io/learn/docs/mcp/overview" },
  { label: "Hot Updater on GitHub", href: "https://github.com/gronxb/hot-updater" },
  { label: "Hot Updater bundle signing", href: "https://hot-updater.dev/docs/guides/bundle-signing" },
];

/** One card of the "who can publish to your users' devices" scorecard. */
export type KeyCard = { name: string; level: Level; answer: string; detail: string; sources: Source[] };

export const keyCards: KeyCard[] = [
  {
    name: "PatchPilot",
    level: "yes",
    answer: "Only people who hold your keys.",
    detail: "The content key signs the update and the deployment key signs every rollout step. The server holds neither, so it cannot publish on its own.",
    sources: [{ label: "How signing works", href: "/docs/signing" }],
  },
  {
    name: "Expo EAS Update",
    level: "partial",
    answer: "Your key on the Production and Enterprise plans.",
    detail: "Code signing with your own certificate is limited to those plans.",
    sources: ota("Expo EAS Update").sources.slice(0, 1),
  },
  {
    name: "Bitrise CodePush",
    level: "yes",
    answer: "Your key, on every plan.",
    detail: "One RSA key. No rotation procedure documented.",
    sources: ota("Bitrise CodePush").sources.slice(0, 1),
  },
  {
    name: "App Center CodePush",
    level: "no",
    answer: "Nobody. The service is retired.",
    detail: "Retired 31 March 2025. The server was open-sourced, then archived.",
    sources: ota("App Center CodePush").sources,
  },
];
