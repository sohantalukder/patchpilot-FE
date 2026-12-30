import Link from "next/link";

import { DeviceLifecycle } from "../../visuals/device-lifecycle";
import { AtAGlance } from "../at-a-glance";
import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata("/docs/react-native-sdk", "Install and wire the PatchPilot SDK into a bare React Native 0.89 app, and use its JavaScript API.");

const statuses = [
  { s: "update_available", m: "An update was downloaded, verified and waits for the next cold start." },
  { s: "withdrawn", m: "The deployment was withdrawn. The next start uses the bundle in the store build." },
  { s: "no_update", m: "Nothing new for this installation." },
  { s: "quarantined", m: "An update was offered, but it already failed on this device and was set aside." },
  { s: "temporarily_unavailable", m: "The delivery API could not answer. Try again later." },
  { s: "error", m: "Something went wrong; the error field says what. Nothing changed." },
  { s: "disabled", m: "The build has no valid embedded file, so the SDK does nothing." },
];

const statusFields = [
  { f: "running", m: "The update this process runs, or embedded." },
  { f: "currentUpdateId", m: "The last known good update, if any." },
  { f: "pendingUpdateId", m: "A downloaded update waiting for the next cold start, if any." },
  { f: "generation", m: "The highest rollout generation this installation has accepted." },
  { f: "channel, runtimeId", m: "What the store build was embedded with." },
  { f: "installationId", m: "A random ID for this installation. It changes when the app is reinstalled." },
  { f: "quarantined", m: "IDs of updates set aside on this device." },
  { f: "lastError", m: "The last problem, if any." },
  { f: "lastCheck", m: "Unix seconds of the last completed check." },
  { f: "telemetry", m: "Whether this installation sends events." },
];

const store = `import { checkStoreUpdate, completeStoreUpdate, openStore, startStoreUpdate } from "@sohantalukder/patchpilot-react-native";

const update = await checkStoreUpdate(); // { latestVersion, priority, stalenessDays } or null; rejects if the check fails
if (update) {
  // Android: Play In-App Updates. Resolves false on iOS.
  if (await startStoreUpdate("flexible")) { /* once Play has downloaded it: */ await completeStoreUpdate(); }
  // iOS: the App Store page for your app's numeric App Store ID. On Android this opens the Play listing.
  await openStore("1234567890");
}`;

export default function ReactNativeSdkPage() {
  return (
    <DocPage href="/docs/react-native-sdk">
      <AtAGlance
        items={[
          "React Native 0.89.x only, on the New Architecture.",
          "A downloaded update starts on the next cold start. The running app never changes under the user.",
          "After a new update starts, markHealthy() opens a 5-second health window.",
          "An update that starts twice without being confirmed healthy is quarantined, and the app goes back to the last good bundle.",
          "With no network, or any error, the app keeps running what it has.",
        ]}
      />
      <DocSection id="support" title="What it supports">
        <div className="table-wrap">
          <table>
            <tbody>
              <tr>
                <th scope="row">React Native</th>
                <td>0.89.x only (tested on 0.89.1)</td>
              </tr>
              <tr>
                <th scope="row">Architecture</th>
                <td>New Architecture (TurboModule)</td>
              </tr>
              <tr>
                <th scope="row">Engine</th>
                <td>Hermes, compiled with the hermes-compiler that ships with your React Native version</td>
              </tr>
              <tr>
                <th scope="row">Android</th>
                <td>7.0 (API 24) and later</td>
              </tr>
              <tr>
                <th scope="row">iOS</th>
                <td>15.1 and later; tested on the simulator, not on a physical iPhone</td>
              </tr>
              <tr>
                <th scope="row">Expo</th>
                <td>Not supported; the CLI refuses Expo projects</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          React Native ships a new minor version about every two months. Each one needs a new SDK release after release builds pass on both
          platforms; until then the CLI refuses the new version.
        </p>
      </DocSection>

      <DocSection id="install" title="Install">
        <p>
          The package is <code>@sohantalukder/patchpilot-react-native</code>, version 0.1.0. Ask{" "}
          <Link href="/support">Support</Link> for access to the SDK packages and the CLI. Install the package, then the pods:
        </p>
        <CodeBlock code={"npm install @sohantalukder/patchpilot-react-native\ncd ios && pod install"} />
      </DocSection>

      <DocSection id="embed" title="Before every store build">
        <p>
          The store build carries a small file with your app&apos;s IDs, its native runtime, its channel, the delivery address and your
          trust root. Write it from the same checkout you build from, after <code>npm install</code> and <code>pod install</code>:
        </p>
        <CodeBlock
          code={`patchpilot embed --platform android --delivery-url https://updates.example.com --channel production --telemetry
patchpilot embed --platform ios --delivery-url https://updates.example.com --channel production --telemetry`}
        />
        <p>
          This writes <code>patchpilot/&lt;platform&gt;/PatchPilot.embedded.json</code>. Any change to native code, native dependencies,
          React Native, Hermes, the build variant or the ABIs gives a new runtime, so run it again before each store build. Leave out{" "}
          <code>--telemetry</code> to send no events at all.
        </p>
      </DocSection>

      <DocSection id="native-setup" title="Native setup">
        <h3>Android</h3>
        <p>
          Add the embedded file to the app&apos;s assets in <code>android/app/build.gradle</code>:
        </p>
        <CodeBlock
          label="build.gradle"
          code={`android {
    sourceSets.main.assets.srcDirs += "../../patchpilot/android"
}`}
        />
        <p>
          Pass the SDK&apos;s choice of bundle to the React host in <code>MainApplication.kt</code>. Debug builds keep using Metro:
        </p>
        <CodeBlock
          label="MainApplication.kt"
          code={`import dev.patchpilot.rn.PatchPilot

override val reactHost: ReactHost by lazy {
  getDefaultReactHost(
    context = applicationContext,
    packageList = PackageList(this).packages,
    jsBundleFilePath = if (BuildConfig.DEBUG) null else PatchPilot.bundleFile(applicationContext),
  )
}`}
        />
        <h3>iOS</h3>
        <p>
          Add <code>patchpilot/ios/PatchPilot.embedded.json</code> to the app target&apos;s resources in Xcode. It sits outside{" "}
          <code>ios/</code>, so add it by reference. Then return the SDK&apos;s choice from your React Native factory delegate:
        </p>
        <CodeBlock
          label="Swift"
          code={`import PatchPilotReactNative

override func bundleURL() -> URL? {
  #if DEBUG
  RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
  #else
  PatchPilot.shared.bundleURL() ?? Bundle.main.url(forResource: "main", withExtension: "jsbundle")
  #endif
}`}
        />
        <p>
          Both hooks run before React starts. The native code decides which bundle launches; JavaScript can never name a file, a URL or a
          key.
        </p>
      </DocSection>

      <DocSection id="javascript-api" title="JavaScript API">
        <CodeBlock
          label="TypeScript"
          code={`import { checkForUpdate, getStatus, markHealthy, setTelemetryEnabled } from "@sohantalukder/patchpilot-react-native";

// Once your first screen works:
markHealthy();

// When it suits your app, for example at launch:
const result = await checkForUpdate(); // { status, updateId, error }`}
        />
        <h3>
          <code>checkForUpdate(): Promise&lt;CheckResult&gt;</code>
        </h3>
        <p>
          Asks the delivery API for an update. A verified update is downloaded and staged for the next cold start. It never rejects:
          problems come back as a status. The result is <code>{"{ status, updateId, error }"}</code>, where status is one of:
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">status</th>
                <th scope="col">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {statuses.map((s) => (
                <tr key={s.s}>
                  <td>
                    <code>{s.s}</code>
                  </td>
                  <td>{s.m}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          There is no call to apply an update immediately. The running app never changes under the user; a downloaded update starts on the
          next cold start.
        </p>
        <h3>
          <code>markHealthy(): void</code>
        </h3>
        <p>Required. Call it once your first screen renders and the app can do its main job. See the health window below.</p>
        <h3>
          <code>getStatus(): Promise&lt;Status&gt;</code>
        </h3>
        <p>What the SDK runs and remembers, for a diagnostics screen or a support ticket:</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Field</th>
                <th scope="col">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {statusFields.map((s) => (
                <tr key={s.f}>
                  <td>
                    <code>{s.f}</code>
                  </td>
                  <td>{s.m}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3>
          <code>setTelemetryEnabled(enabled: boolean): void</code>
        </h3>
        <p>
          Turns events on or off for this installation, for example after asking the user. Turning them off deletes events not yet sent,
          and the choice survives restarts. Events are only ever sent if the build was embedded with <code>--telemetry</code>.
        </p>
        <h3>
          <code>isSupported: boolean</code>
        </h3>
        <p>True on Android and iOS.</p>
      </DocSection>

      <DocSection id="health-window" title="The health window">
        <DeviceLifecycle />
        <p>
          After a new update starts, <code>markHealthy()</code> opens a 5-second window. If the app is still running at the end of it, the
          update becomes the last known good one and older updates are deleted.
        </p>
        <p>
          Detection is imperfect. A crash inside those 5 seconds counts as a failed start, but an update that renders its first screen and
          breaks later stays. An app that never calls <code>markHealthy()</code> sets aside every update after two starts and stays on its
          store bundle: safe, but useless.
        </p>
      </DocSection>

      <DocSection id="fallback" title="Fallback and quarantine">
        <ul>
          <li>
            An update that starts twice without being confirmed healthy is quarantined and deleted, and the app goes back to the last good
            bundle. A user swiping the app away also counts as a start, which is why the limit is two.
          </li>
          <li>
            Before every start the SDK checks the size and SHA-256 of each file of the update against its signed manifest. A mismatch
            quarantines the update.
          </li>
          <li>A quarantined update is never downloaded again on that device.</li>
          <li>With no network, or any error, the app keeps running what it has.</li>
          <li>
            A store upgrade or a new runtime drops every downloaded update, because updates belong to one runtime. The installation ID
            survives.
          </li>
        </ul>
      </DocSection>

      <DocSection id="telemetry" title="Telemetry">
        <p>
          Events are off unless you embed the build with <code>--telemetry</code>. With it on, the SDK records a session at each cold start
          and, for each update, when it was downloaded (or failed to, with a short code), first started, confirmed healthy or set aside.
        </p>
        <p>
          Each event carries a random ID, its type, a time in seconds and the update ID. A batch adds the app&apos;s IDs, the platform,
          runtime, channel and the installation ID. Since SDK 0.2.0 it also carries the OS version, cut to major and minor (Android 14, iOS 18.2), and the SDK version. There is no device model, advertising ID, IP address, user data, log or stack trace.
          Events wait in a file of at most 200 (the oldest go first) and are sent after an update check, in the same background call.
        </p>
        <p>
          The server records the country each batch came from: it looks the connection&apos;s address up in a local country file, keeps
          the two-letter code and drops the address. Owners and admins can turn this off per app in the console. While it is on, declare
          approximate location in your privacy labels: &ldquo;Coarse Location&rdquo; on the App Store and &ldquo;Approximate
          location&rdquo; on Google Play.
        </p>
        <p>
          Events feed the console&apos;s usage and health charts, a deployment&apos;s guardrail if you set one, and the count of healthy
          activations your plan includes (see <Link href="/docs/billing#healthy-activation">Plans and billing</Link>). If your app asks
          users for consent, call <code>setTelemetryEnabled(false)</code> until they agree. An owner or admin can delete one
          installation&apos;s stored events from the console API.
        </p>
      </DocSection>

      <DocSection id="update-prompts" title="Update prompts">
        <p>
          These tell the app when a newer store build is out, as opposed to an over-the-air update. They ask the delivery API&apos;s{" "}
          <code>POST /v1/store/check</code> with the build&apos;s version name.
        </p>
        <CodeBlock code={store} label="TypeScript" />
        <p>
          On Android, <code>checkStoreUpdate()</code> returns an update only when Play also offers one to this device, and the SDK depends on{" "}
          <code>com.google.android.play:app-update:2.1.0</code>. The SDK doesn&apos;t report Play&apos;s download progress, so call{" "}
          <code>completeStoreUpdate()</code> when it suits the app, for example on the next resume. Pass your own App Store ID to{" "}
          <code>openStore()</code>: the server&apos;s answer never names a store page. Nothing here blocks the app or forces an update; the
          app decides whether and when to ask.
        </p>
        <p>
          Config, flags and resource files are a separate package; see the{" "}
          <Link href="/docs/sdk/react-native-data">React Native data SDK</Link>.
        </p>
      </DocSection>

      <DocSection id="guarantees" title="What it guarantees, and what it does not">
        <p>
          The SDK only runs bundles whose content and rollout step verify against the root in the store build, for this app, platform,
          native runtime and channel, at a generation above the last one it accepted. It never replaces native code.
        </p>
        <p>
          The trust root in a store build cannot change without a new store build. Losing the root keys means a new root and a store
          release. See <Link href="/docs/signing">Signing and keys</Link>.
        </p>
      </DocSection>

      <DocSection id="local-testing" title="Local testing">
        <p>
          Plain http is allowed only to <code>127.0.0.1</code> and <code>localhost</code>. A local delivery API works through{" "}
          <code>adb reverse tcp:8082 tcp:8082</code> on Android and directly from the iOS simulator. Android also needs a network security
          config that allows cleartext to those two hosts; remove it from a production app. A physical iPhone needs https that it trusts.
        </p>
      </DocSection>
    </DocPage>
  );
}
