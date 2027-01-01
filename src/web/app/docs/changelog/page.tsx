import Link from "next/link";

import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata(
  "/docs/changelog",
  "Versions of the PatchPilot React Native SDK, CLI, data SDKs for Kotlin, Swift, Kotlin Multiplatform, Flutter and React Native, and the monitor SDKs, with what changed in each.",
);

type Version = { version: string; date: string; changes: string[] };
type Package = { id: string; title: string; names: string[]; versions: Version[] };

const packages: Package[] = [
  {
    id: "react-native-sdk",
    title: "React Native SDK",
    names: ["@sohantalukder/patchpilot-react-native"],
    versions: [
      {
        version: "0.2.0",
        date: "2026-12-27",
        changes: [
          "Event batches carry the OS version, cut to major and minor, and the SDK version. Nothing else is added: no device model, IP address or free text.",
          "Store update prompts: checkStoreUpdate, startStoreUpdate, completeStoreUpdate and openStore. Adds com.google.android.play:app-update:2.1.0 on Android and uses StoreKit on iOS. Never forces an update.",
          "MIT license.",
          "Not compiled in a React Native host app with the native code that passes the OS and SDK versions in.",
        ],
      },
      {
        version: "0.1.0",
        date: "2026-12-25",
        changes: [
          "Signed Hermes bundle updates for bare React Native: check, download, verify against the embedded root, start on the next launch, fall back to the embedded bundle.",
          "iOS TurboModule and startup timing.",
          "Opt-in device events, off unless the build is embedded with --telemetry.",
        ],
      },
    ],
  },
  {
    id: "react-native-data",
    title: "React Native data SDK",
    names: ["@sohantalukder/patchpilot-react-native-data"],
    versions: [
      {
        version: "0.1.0",
        date: "2026-12-26",
        changes: [
          "TurboModule over the Kotlin and Swift data SDKs: signed config, flags and resources, plus storeStatus(). JavaScript does no verification.",
          "The app reads the native SDKs from Maven Local and a local CocoaPods path, with iOS 16 in the Podfile.",
        ],
      },
    ],
  },
  {
    id: "kotlin",
    title: "Kotlin and Kotlin Multiplatform",
    names: ["io.github.sohantalukder:patchpilot-data", "io.github.sohantalukder:patchpilot-store"],
    versions: [
      {
        version: "0.1.0",
        date: "2026-12-26",
        changes: [
          "patchpilot-data: data protocol v1 with the shared test vectors, the data engine and the public API.",
          "Fixes before release: data generations survive a change to the embedded file, which closed a replay of older unexpired steps; reports data_available after a switch, like Swift; never follows redirects.",
          "storeStatus() for the store check, and an optional appStoreId in the embedded file.",
          "patchpilot-store: Play In-App Updates, the App Store page and openStore(activity) for the Play listing.",
          "reportSession() (added 2026-12-30): one session event per launch for Insights, sent only when the app calls it.",
          "The Maven group moved from dev.patchpilot to io.github.sohantalukder before any release. MIT license.",
          "Signed UI screens (added 2027-01-01): screen(id) and screenFailure(id), and the new patchpilot-ui artifact that draws them with Compose Multiplatform.",
        ],
      },
    ],
  },
  {
    id: "swift",
    title: "Swift",
    names: ["PatchPilotData", "PatchPilotStore"],
    versions: [
      {
        version: "0.1.0",
        date: "2026-12-26",
        changes: [
          "PatchPilotData: data protocol core with the shared test vectors, the data engine and the public API.",
          "Fix before release: data generations survive a change to the embedded file.",
          "storeStatus() and an optional appStoreId.",
          "PatchPilotStore with check() and openStore(from:).",
          "reportSession() (added 2026-12-30): one session event per launch for Insights, sent only when the app calls it.",
          "A local PatchPilotData.podspec for the React Native data SDK. Its source tag does not exist.",
          "Signed UI screens (added 2027-01-01): screen(_:) and screenFailure(_:), and the new PatchPilotUI library that draws them with SwiftUI.",
          "MIT license.",
        ],
      },
    ],
  },
  {
    id: "flutter",
    title: "Flutter",
    names: ["patchpilot_data"],
    versions: [
      {
        version: "0.1.0",
        date: "2026-12-26",
        changes: [
          "Dart API over Pigeon, with the Android host on the Kotlin SDK and the iOS host on the Swift SDK.",
          "Fix before release: Android getters read one snapshot.",
          "PatchPilotStore over the native store modules.",
          "Signed UI screens (added 2027-01-01): screen(), screenFailure() and the PatchPilotScreen widget, fed by the native SDKs.",
          "reportSession() (added 2026-12-30): one session event per launch for Insights, sent only when the app calls it.",
          "MIT license.",
        ],
      },
    ],
  },
  {
    id: "monitor",
    title: "App monitoring",
    names: [
      "@sohantalukder/patchpilot-react-native-monitor",
      "patchpilot_monitor",
      "io.github.sohantalukder:patchpilot-monitor",
      "PatchPilotMonitor",
    ],
    versions: [
      {
        version: "0.1.0",
        date: "2026-12-31",
        changes: [
          "Logs, errors and sessions with consent, redaction, a device queue and a per-installation token; readable JavaScript, R8, native, Dart and iOS frames.",
          "Android crashes and ANRs from the OS exit records; iOS crashes and hangs from MetricKit.",
          "Masked screenshots and frames with errors, session replay, and user feedback.",
          "Traces, app starts, screen loads, HTTP timing, custom metrics and, on Android, profiles.",
          "Not published: ask Support for the packages. MIT license.",
        ],
      },
    ],
  },
];

export default function ChangelogPage() {
  return (
    <DocPage href="/docs/changelog">
      {packages.map((p) => (
        <DocSection key={p.id} id={p.id} title={p.title}>
          <p>
            {p.names.length > 1 ? "Packages: " : "Package: "}
            {p.names.map((n, i) => (
              <span key={n}>
                {i > 0 ? " and " : null}
                <code>{n}</code>
              </span>
            ))}
            .
          </p>
          {p.versions.map((v) => (
            <div key={v.version}>
              <h3>
                {v.version} ({v.date})
              </h3>
              <ul>
                {v.changes.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          ))}
        </DocSection>
      ))}

      <DocSection id="cli" title="CLI">
        <p>
          The <code>patchpilot</code> CLI&apos;s version is set at build time; a plain build from source reports <code>dev</code>. <code>patchpilot version</code> prints it. The commands
          in the current build are on the <Link href="/docs/cli">CLI</Link> page.
        </p>
      </DocSection>

      <DocSection id="versioning" title="Versioning">
        <ul>
          <li>The SDKs use semantic versions. Each version above lists what you change when you move to it.</li>
          <li>The date beside each version is when it was set in the source.</li>
          <li>
            Apps keep an SDK version for years, so the server stays compatible with every SDK it has shipped. It never removes or changes
            the meaning of a field, status or endpoint a released SDK uses under <code>/v1</code>. A breaking change gets a new path or
            protocol number, served next to v1.
          </li>
          <li>
            When an SDK sends something new, PatchPilot deploys the server before it releases that SDK. The delivery API refuses unknown
            fields, so the other order would drop events from apps on the new SDK.
          </li>
          <li>
            Upgrading the React Native SDK changes native code, so the app gets a new runtime. Run <code>patchpilot embed</code> again,
            ship a store build, and publish updates for both runtimes while both are installed.
          </li>
          <li>Each React Native minor version needs a new SDK release. Until then the CLI refuses that version.</li>
        </ul>
      </DocSection>
    </DocPage>
  );
}
