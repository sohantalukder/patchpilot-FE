import { buttonVariants } from "@patchpilot/ui/components/button";
import { Atom, Feather, Layers, Smartphone, Store, ToggleRight } from "lucide-react";
import type { Metadata } from "next";

import { AtAGlance } from "../docs/at-a-glance";
import { JsonLd } from "../json-ld";
import { CapabilityMatrix, type MatrixTool, matrixFrom } from "../visuals/capability-matrix";
import { KeysScorecard } from "../visuals/keys-scorecard";
import { PlatformCoverage } from "../visuals/platform-coverage";
import { RolloutSimulator } from "../visuals/rollout-simulator";
import { breadcrumbs } from "./breadcrumbs";
import { CheckedNote } from "./compare-table";
import { CompareSection as Section } from "./compare-section";
import {
  flagColumns,
  flagCompetitors,
  flutterColumns,
  flutterCompetitors,
  otaColumns,
  otaCompetitors,
  patchpilotFlags,
  patchpilotFlutter,
  patchpilotOta,
  patchpilotStore,
  storeColumns,
  storeCompetitors,
} from "./competitors";
import { PageIntro } from "./page-intro";
import { PlatformPanel } from "./platform-panel";
import { type PlatformTab, PlatformTabs } from "./platform-tabs";

const description =
  "How PatchPilot compares on React Native, Flutter, native Android and iOS, Kotlin Multiplatform, feature flags and store releases: Expo EAS Update, CodePush successors, Shorebird, Firebase Remote Config, LaunchDarkly, ConfigCat, Statsig, Fastlane, Bitrise and Codemagic.";

export const metadata: Metadata = {
  title: "How PatchPilot compares on every platform",
  description,
  alternates: { canonical: "/compare" },
  openGraph: { title: "How PatchPilot compares", description, url: "/compare" },
};

const ai = { label: "AI agents and MCP", href: "/docs/ai" };
const ours = (...sources: { label: string; href: string }[]): MatrixTool => ({ name: "PatchPilot", sources: [...sources, ai] });

const ota = matrixFrom(ours({ label: "Signing docs", href: "/docs/signing" }), otaColumns, patchpilotOta, otaCompetitors);
const flutter = matrixFrom(ours({ label: "Flutter SDK", href: "/docs/sdk/flutter" }, { label: "Remote config and flags", href: "/docs/data" }), flutterColumns, patchpilotFlutter, flutterCompetitors);
const dataDocs = { label: "Remote config and flags", href: "/docs/data" };
const flags = matrixFrom(ours(dataDocs), flagColumns, patchpilotFlags, flagCompetitors);
const native = matrixFrom(ours({ label: "Kotlin SDK", href: "/docs/sdk/kotlin" }, { label: "Swift SDK", href: "/docs/sdk/swift" }), flagColumns, patchpilotFlags, flagCompetitors, [
  "android",
  "ios",
  "signed",
  "defaults",
  "targeting",
  "percentage",
  "experiments",
  "agents",
]);
const kmp = matrixFrom(ours({ label: "Kotlin Multiplatform SDK", href: "/docs/sdk/kmp" }), flagColumns, patchpilotFlags, flagCompetitors, [
  "kmp",
  "android",
  "ios",
  "signed",
  "defaults",
  "targeting",
  "percentage",
  "hosting",
]);
const store = matrixFrom(ours({ label: "Store releases", href: "/docs/store-releases" }), storeColumns, patchpilotStore, storeCompetitors);

const glance = [
  "Bare React Native apps get signed code updates. Flutter, Kotlin, Swift and Kotlin Multiplatform apps get signed config, flags and resources, never code.",
  "Only people who hold your keys can publish an update or a data revision. The server cannot sign one or start a rollout on its own.",
  "Google Play and App Store releases run from the same account, with an optional second approver for production steps (enforced when the store key is saved in PatchPilot).",
  "Shorebird pushes Dart code, and Firebase, LaunchDarkly, ConfigCat and Statsig go much further on targeting and experiments. Each tab below says where the others are stronger.",
];

const matrix = (label: string, m: ReturnType<typeof matrixFrom>) => (
  <>
    <CapabilityMatrix label={label} tools={m.tools} rows={m.rows} />
    <CheckedNote />
  </>
);

const icon = "size-4";

const tabs: PlatformTab[] = [
  {
    id: "react-native",
    label: "React Native updates",
    icon: <Atom className={icon} />,
    content: (
      <PlatformPanel
        title="React Native updates"
        intro={
          <p>
            Whole Hermes bundles and assets for bare React Native apps on Android and iOS, signed with your keys. Rollouts go out in signed
            percentage steps, protected channels wait for an approver, devices roll back on their own when the health check fails, and
            guardrails pause a rollout when rollbacks climb. The React Native data SDK adds config, flags and resources.
          </p>
        }
        gets={["code", "config", "flags", "resources", "store"]}
        gap={<p>No Expo apps and no diff updates: every update is a whole bundle. Expo EAS Update covers Expo apps, and Stallion and Codemagic Patch ship diffs.</p>}
        matrix={matrix("Over-the-air update tools compared", ota)}
        links={[
          { label: "PatchPilot vs Expo EAS Update", href: "/compare/expo-updates" },
          { label: "PatchPilot vs CodePush", href: "/compare/codepush" },
        ]}
      />
    ),
  },
  {
    id: "flutter",
    label: "Flutter",
    icon: <Feather className={icon} />,
    content: (
      <PlatformPanel
        title="Flutter"
        intro={
          <p>
            Signed config, flags and resource files through a plugin over the Kotlin and Swift SDKs, which check every signature before the
            app reads a value. Flutter builds can also go through PatchPilot&apos;s store release commands.
          </p>
        }
        gets={["config", "flags", "resources", "store"]}
        gap={<p>Data only. PatchPilot does not push Dart code. Shorebird does, with signed patches, percentage rollouts and rollback.</p>}
        matrix={matrix("Flutter tools compared", flutter)}
        links={[
          { label: "PatchPilot vs Shorebird and Firebase", href: "/compare/flutter" },
          { label: "Flutter SDK docs", href: "/docs/sdk/flutter" },
        ]}
      />
    ),
  },
  {
    id: "native",
    label: "Native Android and iOS",
    icon: <Smartphone className={icon} />,
    content: (
      <PlatformPanel
        title="Native Android and iOS"
        intro={
          <p>
            The Kotlin SDK (Android and the JVM) and the Swift SDK (iOS) read signed config, flags and resource files at run time. Each build
            embeds its defaults, so the app works before the first revision arrives.
          </p>
        }
        gets={["config", "flags", "resources", "store"]}
        gap={<p>Data only, no native code. Targeting is simpler than in LaunchDarkly, Statsig or Firebase, and there is no experiment analysis.</p>}
        matrix={matrix("Config and flag tools for native apps compared", native)}
        links={[
          { label: "Feature flags compared", href: "/compare/feature-flags" },
          { label: "Kotlin SDK docs", href: "/docs/sdk/kotlin" },
          { label: "Swift SDK docs", href: "/docs/sdk/swift" },
        ]}
      />
    ),
  },
  {
    id: "kmp",
    label: "Kotlin Multiplatform",
    icon: <Layers className={icon} />,
    content: (
      <PlatformPanel
        title="Kotlin Multiplatform"
        intro={<p>Call the Kotlin data SDK from shared code and get the same signed config, flags and resources on Android and iOS.</p>}
        gets={["config", "flags", "resources", "store"]}
        gap={<p>Data only. Of the flag tools here, ConfigCat also documents a Kotlin Multiplatform SDK, with far more targeting and an on-premise plan.</p>}
        matrix={matrix("Config and flag tools for Kotlin Multiplatform compared", kmp)}
        links={[
          { label: "Feature flags compared", href: "/compare/feature-flags" },
          { label: "Kotlin Multiplatform SDK docs", href: "/docs/sdk/kmp" },
        ]}
      />
    ),
  },
  {
    id: "flags",
    label: "Feature flags and config",
    icon: <ToggleRight className={icon} />,
    content: (
      <PlatformPanel
        title="Feature flags and config"
        intro={
          <p>
            Typed config, flags with ordered rules and percentage splits, and resource files. You sign each revision and each rollout step
            with your keys, and every SDK checks both on the device before it uses a value.
          </p>
        }
        gets={["config", "flags", "resources"]}
        gap={
          <p>
            Rules match platform, channel, app version and attributes your code passes in. Firebase, LaunchDarkly, ConfigCat and Statsig target
            far more finely, and most of them run experiments.
          </p>
        }
        matrix={matrix("Remote config and feature flag tools compared", flags)}
        links={[
          { label: "Feature flags compared", href: "/compare/feature-flags" },
          { label: "Remote config docs", href: "/docs/data" },
        ]}
      />
    ),
  },
  {
    id: "store",
    label: "Store releases",
    icon: <Store className={icon} />,
    content: (
      <PlatformPanel
        title="Store releases"
        intro={
          <p>
            The patchpilot store commands upload builds and move them through Google Play and App Store Connect with your own store key.
            Production steps wait for a second member&apos;s approval, and the console&apos;s Store page shows where each release stands. They
            work for React Native, Flutter, native and Kotlin Multiplatform builds.
          </p>
        }
        gets={["store"]}
        gap={
          <p>
            No store listings, screenshots or metadata. The second approver is enforced only when the store key is saved in PatchPilot and
            kept out of members&apos; hands.
          </p>
        }
        matrix={matrix("Store release tools compared", store)}
        links={[
          { label: "Store releases compared", href: "/compare/store-releases" },
          { label: "Store release docs", href: "/docs/store-releases" },
        ]}
      />
    ),
  },
];

const linkClass = "font-medium text-brand-text underline decoration-brand-text/40 underline-offset-4 hover:decoration-brand-text";

export default function ComparePage() {
  return (
    <>
      <JsonLd data={breadcrumbs([{ name: "Compare", path: "/compare" }])} />
      <PageIntro eyebrow="Compare" title="How PatchPilot compares">
        <p>
          PatchPilot sends signed over-the-air updates to bare React Native apps, signed config, flags and resources to Flutter, Kotlin,
          Swift and Kotlin Multiplatform apps, and runs Google Play and App Store releases from the same account. This page sets it next to
          the tools you are likely weighing on each platform, including the places where they do more.
        </p>
      </PageIntro>
      <PlatformCoverage />
      <AtAGlance items={glance} />

      <Section
        id="table"
        eyebrow="By platform"
        title="Pick your platform"
        lead="Each tab shows what PatchPilot sends to that platform, what it leaves out, and the tools to weigh it against. Where a vendor's documentation says nothing, the cell says Not documented."
      >
        <PlatformTabs label="Platforms" tabs={tabs} />
        <p className="mt-6 max-w-3xl text-sm leading-6 text-muted-foreground">
          This page lists no prices. Each vendor&apos;s own pricing page has them, for example{" "}
          <a href="https://expo.dev/pricing" className={linkClass}>
            Expo pricing
          </a>{" "}
          and{" "}
          <a href="https://revopush.org/pricing.html" className={linkClass}>
            Revopush pricing
          </a>
          .
        </p>
      </Section>

      <Section id="who" eyebrow="Fit" title="Who it is for" lead="Small mobile teams where the same people write the code, ship updates and approve rollouts.">
        <div className="doc-prose max-w-3xl">
          <p>
            You ship a bare React Native app on Android and iOS, without Expo. You want to fix JavaScript bugs between store releases and
            you want to be the only party who can sign what reaches your users&apos; devices.
          </p>
          <p>
            If you also ship Kotlin, Swift, Kotlin Multiplatform or Flutter apps, you can send them signed remote config, feature flags and
            resources from the same account, and run their store releases there too. That is data only; PatchPilot does not push Dart or
            native code.
          </p>
        </div>
      </Section>

      <Section id="differences" eyebrow="Differences" title="What PatchPilot does differently" lead="Compared with the tools in the tabs above.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>
              You can rotate content, deployment and root keys over the air through a threshold-signed root chain. You need a new store build
              only if you lose a threshold of root keys. Expo needs a new binary to change its signing certificate.
            </li>
            <li>
              Signing with your own key comes with every plan. Bitrise CodePush does the same; Expo limits it to its Production and Enterprise
              plans.
            </li>
            <li>
              Approvals on protected channels, signed percentage steps, automatic rollback on the device when the health check fails, and
              guardrails that pause a rollout when the rollback rate climbs all work together in one release flow.
            </li>
            <li>It has no Expo dependency, so a bare React Native app does not take on expo-updates or Expo modules.</li>
            <li>
              Config, flags and resources for Kotlin, Swift, Kotlin Multiplatform and Flutter are signed and checked on the device. Firebase
              Remote Config, LaunchDarkly, ConfigCat and Statsig do not document signed payloads.
            </li>
            <li>Google Play and App Store Connect release status, staged rollout control and production approvals sit next to your OTA updates.</li>
          </ul>
        </div>
        <div className="mt-12">
          <KeysScorecard />
        </div>
      </Section>

      <Section
        id="rollouts"
        eyebrow="Rollout safety"
        title="Staged rollouts and guardrails"
        lead="Step a rollout through the usual percentages, then switch on a bad update to see a guardrail pause it."
      >
        <RolloutSimulator />
      </Section>

      <Section id="others-stronger" eyebrow="Trade-offs" title="Where others are stronger" lead="Check these before you decide.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>Expo EAS Update fits Expo apps and Continuous Native Generation, is mature and has a large ecosystem. PatchPilot does not support Expo.</li>
            <li>Shorebird pushes Dart code to Flutter apps. PatchPilot sends Flutter apps config, flags and resources, never code.</li>
            <li>
              Bitrise CodePush has a free tier. Hot Updater is open source under MIT and runs on your own storage. Codemagic Patch can be
              self-hosted. PatchPilot is not open source and you cannot host it yourself.
            </li>
            <li>Stallion and Codemagic Patch ship diff updates. PatchPilot ships whole bundles, so each update is a larger download.</li>
            <li>
              LaunchDarkly and Statsig offer much deeper targeting and experimentation than PatchPilot&apos;s flags. Firebase Remote Config pairs
              with Firebase A/B Testing, and ConfigCat has an on-premise plan.
            </li>
            <li>
              Fastlane runs in any CI and Codemagic publishes at the end of its own builds, so neither adds a separate service. Bitrise
              Release Management has approval tasks and stage-by-stage tracking inside Bitrise.
            </li>
          </ul>
        </div>
      </Section>

      <Section id="not-for-you" eyebrow="Fit" title="When not to choose PatchPilot" lead="Pick another tool in these cases.">
        <div className="doc-prose max-w-3xl">
          <ul>
            <li>Your app uses Expo, or you plan to adopt it.</li>
            <li>You need to push Dart or native code to a Flutter or native app.</li>
            <li>You must run the update server inside your own infrastructure.</li>
            <li>Your users are on slow or metered connections and you need diff updates to keep downloads small.</li>
            <li>You want experiments and fine-grained audience targeting more than signed config.</li>
            <li>You want store listings, screenshots and metadata managed in the same tool as your releases.</li>
          </ul>
        </div>
      </Section>

      <Section id="next" eyebrow="Next" title="Read more" lead="Detailed comparisons and the docs behind the claims on this page.">
        <div className="flex flex-wrap gap-3">
          {[
            { label: "PatchPilot vs Expo EAS Update", href: "/compare/expo-updates" },
            { label: "PatchPilot vs CodePush", href: "/compare/codepush" },
            { label: "Flutter: Shorebird and Firebase", href: "/compare/flutter" },
            { label: "Feature flags compared", href: "/compare/feature-flags" },
            { label: "Store releases compared", href: "/compare/store-releases" },
            { label: "How signing works", href: "/docs/signing" },
          ].map((l) => (
            <a key={l.href} href={l.href} className={buttonVariants({ variant: "outline", size: "lg" })}>
              {l.label}
            </a>
          ))}
          <a href="/docs/get-started" className={buttonVariants({ size: "lg" })}>
            Get started
          </a>
        </div>
      </Section>
    </>
  );
}
