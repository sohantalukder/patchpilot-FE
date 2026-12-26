import type { Metadata } from "next";
import Link from "next/link";

import { CodeBlock } from "../../code-block";
import { DocPage } from "../../doc-page";
import { DocSection } from "../../doc-section";
import { Note } from "../../note";

export const metadata: Metadata = {
  title: "Kotlin Multiplatform SDK · PatchPilot docs",
  description: "Read signed remote config, feature flags and resource files from Kotlin Multiplatform common code on Android and iOS.",
};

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
        <Note title="Not published yet">
          The library isn&apos;t on a public Maven repository, and the data protocol hasn&apos;t had its independent security review.
          Don&apos;t ship it to production users before that review.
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
