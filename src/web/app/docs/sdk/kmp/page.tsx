import Link from "next/link";

import { CodeBlock } from "../../code-block";
import { DocPage } from "../../doc-page";
import { DocSection } from "../../doc-section";
import { Note } from "../../note";
import { docMetadata } from "../../doc-metadata";

const session = `// commonMain, once per launch
scope.launch { data.reportSession() }`;

export const metadata = docMetadata("/docs/sdk/kmp", "Read signed remote config, feature flags and resource files from Kotlin Multiplatform common code on Android and iOS.");

const install = `// build.gradle.kts of your shared module
kotlin {
    // your Android target, plus iosArm64() and iosSimulatorArm64()
    sourceSets {
        commonMain.dependencies {
            implementation("io.github.sohantalukder:patchpilot-data:0.1.0")
        }
    }
}`;

const create = `// androidMain
val data = PatchPilotData.create(context)   // reads src/main/assets/PatchPilotData.embedded.json

// iosMain
val data = PatchPilotData.create()          // reads PatchPilotData.embedded.json from the main bundle`;

const common = `// commonMain
class HomeModel(private val data: PatchPilotData) {
    val title get() = data.string("home.title", "Welcome")
    val maxItems get() = data.int("maxItems", 20)

    fun newCheckout(tier: String) = data.flag("checkout.v2", mapOf("tier" to tier))?.variant == "new"

    suspend fun refresh() = data.refresh()
}`;

const storeInstall = `commonMain.dependencies {
    implementation("io.github.sohantalukder:patchpilot-data:0.1.0")
    implementation("io.github.sohantalukder:patchpilot-store:0.1.0")
}`;

const store = `// commonMain: check() is common
suspend fun newerBuild(store: StoreUpdates) = store.check()   // StoreUpdate(latestVersion, priority, stalenessDays), or null

// androidMain: Play In-App Updates
val store = StoreUpdates(context, data)
if (store.check() != null) store.startFlexible(launcher)   // or startImmediate, or openStore(activity) for the Play listing

// iosMain: the App Store page named by appStoreId
val store = StoreUpdates(data)
if (store.check() != null) store.openStore(from = viewController)`;

export default function KmpSdkPage() {
  return (
    <DocPage href="/docs/sdk/kmp">
      <DocSection id="status" title="Status">
        <p>
          The <Link href="/docs/sdk/kotlin">Kotlin SDK</Link> is a Kotlin Multiplatform library, so shared code can read{" "}
          <Link href="/docs/data">remote config, flags and resource files</Link> on Android and iOS with one API. Its targets are Android
          (minSdk 24), JVM, <code>iosArm64</code> and <code>iosSimulatorArm64</code>. It is built with Kotlin 2.3.21 and kotlinx-coroutines
          1.11.0.
        </p>
        <Note title="Getting the SDK">
          Ask <Link href="/support">Support</Link> for access to the SDK packages and the CLI.
        </Note>
      </DocSection>

      <DocSection id="install" title="Install">
        <p>
          Run <code>./gradlew publishToMavenLocal</code> in <code>sdk/kotlin</code> of a PatchPilot checkout and add{" "}
          <code>mavenLocal()</code> to your repositories, or add <code>includeBuild(&quot;path/to/patchpilot-BE/sdk/kotlin&quot;)</code> to{" "}
          <code>settings.gradle.kts</code>. Then depend on it from common code:
        </p>
        <CodeBlock code={install} label="build.gradle.kts" />
      </DocSection>

      <DocSection id="embedded-file" title="The embedded file">
        <p>
          Each platform ships its own <code>PatchPilotData.embedded.json</code>, with <code>platform</code> set to match: in{" "}
          <code>src/main/assets/</code> of the Android app, and in the main bundle of the iOS app. The fields are listed on the{" "}
          <Link href="/docs/sdk/kotlin#embedded-file">Kotlin SDK</Link> page. The Swift SDK reads the same file.
        </p>
      </DocSection>

      <DocSection id="api" title="Reading values">
        <p>
          Reading the embedded file is platform code, so create the instance in each platform source set, once, and pass it to common code.
        </p>
        <CodeBlock code={create} label="kotlin" />
        <CodeBlock code={common} label="kotlin" />
        <p>
          The getters, <code>flag</code>, <code>resource</code>, <code>refresh</code> and <code>changes</code> are the same as on the{" "}
          <Link href="/docs/sdk/kotlin#api">Kotlin SDK</Link> page.
        </p>
      </DocSection>

      <DocSection id="values" title="Where values come from">
        <p>
          The active signed revision first, then the embedded defaults, then the default you pass in. A signed value of another type is
          skipped, never cast. <code>flag()</code> returns null until a signed revision defines the flag, and attributes stay on the device.
          The app version for <code>appVersion</code> conditions is the package&apos;s <code>versionName</code> on Android and{" "}
          <code>CFBundleShortVersionString</code> on iOS.
        </p>
      </DocSection>

      <DocSection id="refresh" title="Refresh and changes">
        <p>
          <code>refresh()</code> is a suspend function that never throws; a failure keeps the current values. Call it when it suits your app.{" "}
          <code>changes</code> is a <code>StateFlow</code> that emits a new snapshot after each switch or withdrawal. State lives in{" "}
          <code>filesDir/patchpilot-data/&lt;appId&gt;</code> on Android and in{" "}
          <code>Application Support/patchpilot-data/&lt;appId&gt;</code> on iOS, which is excluded from backup.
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
          <code>io.github.sohantalukder:patchpilot-store</code> 0.1.0, from the same <code>sdk/kotlin</code> build, tells the app when a
          newer store build is out. Its targets are Android, <code>iosArm64</code> and <code>iosSimulatorArm64</code>, with no JVM target, so a shared module that also targets the JVM can&apos;t put it in{" "}
          <code>commonMain</code>.
        </p>
        <CodeBlock code={storeInstall} label="build.gradle.kts" />
        <p>
          <code>StoreUpdates.check()</code> is common code. Creating the instance and showing the prompt are platform code, because Android
          and iOS work differently.
        </p>
        <CodeBlock code={store} label="kotlin" />
        <ul>
          <li>
            Android uses Play In-App Updates (<code>com.google.android.play:app-update:2.1.0</code>). <code>check()</code> returns an
            update only when Play also offers one to this device; priority and staleness come from Play. The flows, <code>installState</code>{" "}
            and <code>completeUpdate()</code> are described on the <Link href="/docs/sdk/kotlin#update-prompts">Kotlin SDK</Link> page.
          </li>
          <li>
            iOS has no in-app update flow. <code>openStore(from)</code> opens <code>SKStoreProductViewController</code> for the{" "}
            <code>appStoreId</code> in the embedded file (<code>patchpilot data embed --app-store-id</code>) and returns false without it.
            Priority and staleness are null on iOS.
          </li>
        </ul>
        <p>Nothing here blocks the app or forces an update; the app decides whether and when to ask.</p>
      </DocSection>

      <DocSection id="limits" title="Limits">
        <ul>
          <li>Data is signed, not secret. Never put secrets in config.</li>
          <li>
            Each resource is held in memory while it downloads, at most 10 MiB. On iOS, NSURLSession buffers a whole response before the size
            check.
          </li>
          <li>SVG resources are files. Hand them to an image decoder, never to a web view.</li>
          <li>Use one instance per directory. Two processes sharing a directory aren&apos;t coordinated.</li>
        </ul>
      </DocSection>
    </DocPage>
  );
}
