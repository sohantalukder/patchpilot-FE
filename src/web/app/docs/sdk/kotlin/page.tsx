import Link from "next/link";

import { CodeBlock } from "../../code-block";
import { DocPage } from "../../doc-page";
import { DocSection } from "../../doc-section";
import { Note } from "../../note";
import { EmbeddedFile } from "../embedded-file";
import { docMetadata } from "../../doc-metadata";

const session = `lifecycleScope.launch { data.reportSession() }`;

export const metadata = docMetadata("/docs/sdk/kotlin", "Read signed remote config, feature flags and resource files in an Android or JVM app with the PatchPilot Kotlin data SDK.");

const install = `// settings.gradle.kts: either the local Maven repository...
dependencyResolutionManagement {
    repositories { mavenLocal(); google(); mavenCentral() }
}
// ...or a composite build, which needs no publish step
includeBuild("../patchpilot-BE/sdk/kotlin")

// app/build.gradle.kts
dependencies {
    implementation("io.github.sohantalukder:patchpilot-data:0.1.0")
}`;

const use = `// Android: reads the embedded file from the app's assets
val data = PatchPilotData.create(context)
// JVM, or anywhere you pick the files yourself
val data = PatchPilotData(embeddedBytes, "/private/dir/patchpilot-data", appVersion = "2.5.0")

val title = data.string("home.title", "Welcome")
val maxItems = data.int("maxItems", 20)          // Long
val enabled = data.bool("checkout.enabled", false)
val theme = data.json("theme")                   // JSON text, or null

val checkout = data.flag("checkout.v2", mapOf("tier" to "gold"))  // FlagResult(variant, value), or null
val logo = data.resource("img/logo.png")         // local file path, or null

scope.launch { data.refresh() }                  // RefreshResult(status, revisionId, error); never throws
scope.launch { data.changes.collect { snapshot -> render(snapshot.revisionId) } }`;

const storeInstall = `// app/build.gradle.kts, next to patchpilot-data
implementation("io.github.sohantalukder:patchpilot-store:0.1.0")`;

const store = `val store = StoreUpdates(context, data)
val update = store.check()   // StoreUpdate(latestVersion, priority, stalenessDays), or null
if (update != null && update.priority!! >= 3) {
    store.startFlexible(launcher)   // or startImmediate(launcher); overloads take an Activity instead
}
store.installState.collect { if (it.installStatus() == InstallStatus.DOWNLOADED) store.completeUpdate() }`;

export default function KotlinSdkPage() {
  return (
    <DocPage href="/docs/sdk/kotlin">
      <DocSection id="status" title="Status">
        <p>
          <code>io.github.sohantalukder:patchpilot-data</code> 0.1.0 delivers <Link href="/docs/data">remote config, flags and resource files</Link>{" "}
          to an Android app (minSdk 24) or a JVM program. It runs no downloaded code. The same library has iOS targets for{" "}
          <Link href="/docs/sdk/kmp">Kotlin Multiplatform</Link>.
        </p>
        <Note title="Getting the SDK">
          Ask <Link href="/support">Support</Link> for access to the SDK packages and the CLI.
        </Note>
      </DocSection>

      <DocSection id="install" title="Install">
        <p>
          Install it from a checkout of the PatchPilot source. For the local Maven repository, run <code>./gradlew publishToMavenLocal</code>{" "}
          in <code>sdk/kotlin</code> once, and again after it changes. A composite build uses the checkout directly.
        </p>
        <CodeBlock code={install} label="Gradle (Kotlin DSL)" />
      </DocSection>

      <DocSection id="embedded-file" title="The embedded file">
        <p>
          Ship <code>PatchPilotData.embedded.json</code> in <code>src/main/assets/</code>. It tells the SDK where to ask, which app and
          schema this build is, which root to trust and which values to use until signed data arrives.
        </p>
        <EmbeddedFile platform="android" />
      </DocSection>

      <DocSection id="api" title="Reading values">
        <p>Create one instance when the app starts and keep it.</p>
        <CodeBlock code={use} label="kotlin" />
        <p>
          <code>config&lt;T&gt;(key)</code> returns a value typed as <code>Boolean</code>, <code>Long</code>, <code>Double</code> or{" "}
          <code>String</code>, or null when the key is absent or has another type.
        </p>
      </DocSection>

      <DocSection id="values" title="Where values come from">
        <p>
          A getter returns the value from the active signed revision first, then the embedded default, then the default you pass in. A
          signed value of a different type than the getter asks for is skipped, never cast. Flags exist only in signed revisions: with none
          active, <code>flag()</code> returns null and your code picks its own default. Flag attributes stay on the device. For{" "}
          <code>appVersion</code> conditions the SDK uses the package&apos;s <code>versionName</code>.
        </p>
      </DocSection>

      <DocSection id="refresh" title="Refresh and changes">
        <p>
          <code>refresh()</code> is a suspend function that does its network and file work off the main thread. When to call it is your
          choice: at start, on resume or on a timer. It verifies the signed step and revision, downloads and hashes each resource, and
          switches in one atomic write. Any failure, from a network error to a bad signature, keeps the current values. Its status is{" "}
          <code>data_available</code>, <code>withdrawn</code>, <code>no_update</code>, <code>temporarily_unavailable</code> or{" "}
          <code>error</code>.
        </p>
        <p>
          <code>changes</code> is a <code>StateFlow</code> of snapshots that emits after each switch or withdrawal. A withdrawal puts the app
          back on the embedded defaults. State lives in <code>filesDir/patchpilot-data/&lt;appId&gt;</code>.
        </p>
      </DocSection>

      <DocSection id="sessions" title="Sessions">
        <CodeBlock code={session} label="kotlin" />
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
          <code>io.github.sohantalukder:patchpilot-store</code> 0.1.0 tells the app when a newer store build is out. It is a second artifact
          from the same <code>sdk/kotlin</code> build and the same <code>publishToMavenLocal</code> step, so <code>patchpilot-data</code>{" "}
          never pulls in Play libraries. It brings Play In-App Updates (<code>com.google.android.play:app-update:2.1.0</code>).
        </p>
        <CodeBlock code={storeInstall} label="Gradle (Kotlin DSL)" />
        <CodeBlock code={store} label="kotlin" />
        <p>
          <code>check()</code> asks the delivery API&apos;s <code>POST /v1/store/check</code>, which compares the running{" "}
          <code>versionName</code> with the newest production release PatchPilot knows. It returns an update only when PatchPilot knows a
          newer release and Play also offers one to this device, so a staged rollout may not have reached it yet. Priority and staleness come
          from Play. <code>openStore(activity)</code> opens the Play listing instead of an in-app flow. The Play flows only run end to end in
          an app installed from Play, for example through internal app sharing.
        </p>
        <p>
          Nothing here blocks the app or forces an update; the app decides whether and when to ask. To build your own prompt,{" "}
          <code>data.storeStatus()</code> returns the delivery API&apos;s raw answer: <code>status</code> (<code>update_available</code>,{" "}
          <code>up_to_date</code> or <code>unknown</code>), <code>latestVersion</code> and <code>priority</code>.
        </p>
      </DocSection>

      <DocSection id="limits" title="Limits">
        <ul>
          <li>Data is signed, not secret. Never put secrets in config.</li>
          <li>Each resource is held in memory while it downloads, at most 10 MiB.</li>
          <li>SVG resources are files. Hand them to an image decoder, never to a web view.</li>
          <li>Use one instance per directory. Two processes sharing a directory aren&apos;t coordinated.</li>
          <li>An app version with a prerelease tag or a fourth part never matches <code>appVersion</code> conditions.</li>
        </ul>
      </DocSection>
    </DocPage>
  );
}
