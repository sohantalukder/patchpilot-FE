import Link from "next/link";

import { CodeBlock } from "../../code-block";
import { DocPage } from "../../doc-page";
import { DocSection } from "../../doc-section";
import { Note } from "../../note";
import { EmbeddedFile } from "../embedded-file";
import { docMetadata } from "../../doc-metadata";

const session = `Task { await PatchPilotData.shared.reportSession() }   // appVersion defaults to CFBundleShortVersionString`;

export const metadata = docMetadata("/docs/sdk/swift", "Read signed remote config, feature flags and resource files in a native iOS app with the PatchPilotData Swift package.");

const pkg = `dependencies: [.package(path: "../patchpilot-BE/sdk/swift")],
targets: [.target(name: "MyApp", dependencies: [.product(name: "PatchPilotData", package: "swift")])]`;

const use = `import PatchPilotData

// At launch
try PatchPilotData.shared.configure()
Task { await PatchPilotData.shared.refresh() }

// Anywhere
let title = PatchPilotData.shared.string("home.title") ?? "Welcome"
let maxItems = PatchPilotData.shared.int("maxItems") ?? 20
let enabled = PatchPilotData.shared.bool("checkout.enabled") ?? false
let theme = PatchPilotData.shared.json("theme").flatMap { try? JSONDecoder().decode(Theme.self, from: $0) }

let checkout = PatchPilotData.shared.flag("checkout.v2", context: FlagContext(attributes: ["tier": "gold"]))
if checkout?.variant == "new" { showNewCheckout() }

if let url = PatchPilotData.shared.resource("strings/en.json") { load(url) }

for await revision in PatchPilotData.shared.changes { reload() }`;

const swiftUI = `struct Home: View {
    @State private var data = PatchPilotDataModel()
    var body: some View {
        Text(data.string("home.title") ?? "Welcome")
            .task { await data.refresh() }
    }
}`;

const store = `import PatchPilotStore

let store = PatchPilotStore()            // uses PatchPilotData.shared; configure() it first
if let update = try await store.check() {
    // show your own banner for update.latestVersion, then:
    store.openStore(from: viewController)   // SKStoreProductViewController, falls back to the App Store app
}`;

export default function SwiftSdkPage() {
  return (
    <DocPage href="/docs/sdk/swift">
      <DocSection id="status" title="Status">
        <p>
          The <code>PatchPilotData</code> Swift package delivers <Link href="/docs/data">remote config, flags and resource files</Link> to
          a native iOS app. It needs iOS 16 or later and Swift 5.9 tools or later, has no dependencies, and runs no downloaded code.
          Signatures and hashes use CryptoKit.
        </p>
        <Note title="Getting the SDK">
          Ask <Link href="/support">Support</Link> for access to the SDK packages and the CLI.
        </Note>
      </DocSection>

      <DocSection id="install" title="Install">
        <p>
          Add it from a local checkout of the PatchPilot source. In Xcode, choose <strong>File → Add Package Dependencies → Add Local</strong>,
          pick <code>sdk/swift</code> and add the <code>PatchPilotData</code> library to your app target. In a <code>Package.swift</code>:
        </p>
        <CodeBlock code={pkg} label="Package.swift" />
      </DocSection>

      <DocSection id="embedded-file" title="The embedded file">
        <p>
          Add <code>PatchPilotData.embedded.json</code> to your app target&apos;s resources so it is copied into the main bundle. It tells
          the SDK where to ask, which app and schema this build is, which root to trust and which values to use until signed data arrives.
        </p>
        <EmbeddedFile platform="ios" />
      </DocSection>

      <DocSection id="api" title="Reading values">
        <CodeBlock code={use} label="swift" />
        <p>
          On iOS 17 and later, <code>PatchPilotDataModel</code> is an <code>@Observable</code> wrapper. Views that read through it redraw
          when new data arrives.
        </p>
        <CodeBlock code={swiftUI} label="swift" />
      </DocSection>

      <DocSection id="values" title="Where values come from">
        <p>
          A getter returns the value from the active signed revision. If the revision doesn&apos;t have the key, or has it with another
          type, it falls back to the embedded default, and then to nil, so your <code>??</code> default comes last. <code>flag</code>{" "}
          returns nil while no revision is active or when the revision has no such flag. Flags are evaluated on the device and attributes
          never leave it. <code>FlagContext.appVersion</code> defaults to the app&apos;s <code>CFBundleShortVersionString</code>.
        </p>
      </DocSection>

      <DocSection id="refresh" title="Refresh and changes">
        <p>
          The SDK checks for data only when you call <code>refresh()</code>; it doesn&apos;t poll or run in the background. The result has
          a <code>status</code> (<code>data_available</code>, <code>withdrawn</code>, <code>no_update</code>,{" "}
          <code>temporarily_unavailable</code> or <code>error</code>), the active <code>revisionId</code> and, for errors, the failure class,
          such as <code>signature</code>, <code>generation</code>, <code>digest</code> or <code>network</code>. A refresh called while
          another runs waits for it. Any failure keeps the values the app already has.
        </p>
        <p>
          <code>changes</code> yields the active revision ID each time the values switch; nil means back to the embedded defaults, which is
          what a withdrawal does. State lives in Application Support under <code>PatchPilotData/&lt;appId&gt;/</code>, excluded from
          backups.
        </p>
      </DocSection>

      <DocSection id="sessions" title="Sessions">
        <CodeBlock code={session} label="swift" />
        <p>
          Call <code>reportSession()</code> once per launch to see this app in Insights: installations, weekly and monthly active, best time
          to release, OS version, SDK version, channel, country and app version. It sends one session event with the embedded IDs, the
          installation ID, the OS&apos;s major.minor version, the SDK version and the app version, and returns whether the delivery API took
          it. It tries once; a failed report is dropped.
        </p>
        <p>
          Nothing is sent unless you call it. The server keeps each report&apos;s country (never the address) unless the app&apos;s Country
          setting is off, so declare approximate location in your privacy policy and store privacy labels first.
        </p>
      </DocSection>

      <DocSection id="update-prompts" title="Update prompts">
        <p>
          The <code>PatchPilotStore</code> library in the same package tells the app when a newer App Store build is out. Add it to your
          app target next to <code>PatchPilotData</code>. Apple has no API for the latest version, so <code>check()</code> asks the
          delivery API&apos;s <code>POST /v1/store/check</code>, which compares <code>CFBundleShortVersionString</code> with the newest
          release PatchPilot knows.
        </p>
        <CodeBlock code={store} label="swift" />
        <p>
          <code>openStore(from:)</code> opens the page named by <code>appStoreId</code> in the embedded file, never one from the server, and
          returns false without it. Set it with <code>patchpilot data embed --app-store-id</code>. iOS has no in-app update flow, so this is
          the whole prompt. Nothing here blocks the app or forces an update; when to ask is the app&apos;s call (App Store guideline 3.2.2).
          For your own prompt, <code>PatchPilotData.shared.storeStatus()</code> returns the raw answer: <code>status</code>,{" "}
          <code>latestVersion</code> and <code>priority</code>.
        </p>
      </DocSection>

      <DocSection id="limits" title="Limits">
        <ul>
          <li>Data is signed, not secret. Never put secrets in config.</li>
          <li>SVG resources come as files. Don&apos;t load them into a web view.</li>
          <li>Resource files are hashed when downloaded. At launch the SDK only checks that each file is there with its signed size.</li>
          <li>
            If a revision on disk is damaged, the SDK goes back to the defaults and keeps its stored generation, so data returns with the
            next deployment step.
          </li>
          <li>The SDK&apos;s tests run the network client against a fake network, not the real delivery endpoint.</li>
        </ul>
      </DocSection>
    </DocPage>
  );
}
