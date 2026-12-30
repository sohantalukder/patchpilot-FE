import Link from "next/link";

import { CodeBlock } from "../../code-block";
import { DocPage } from "../../doc-page";
import { DocSection } from "../../doc-section";
import { Note } from "../../note";
import { docMetadata } from "../../doc-metadata";

const session = `PatchPilotData.instance.reportSession();`;

export const metadata = docMetadata("/docs/sdk/flutter", "Read signed remote config, feature flags and resource files in a Flutter app with the patchpilot_data plugin.");

const pubspec = `dependencies:
  patchpilot_data:
    path: ../patchpilot-BE/sdk/flutter/patchpilot_data`;

const maven = `cd patchpilot-BE/sdk/kotlin
./gradlew publishToMavenLocal`;

const use = `import 'package:patchpilot_data/patchpilot_data.dart';

final data = PatchPilotData.instance;

final title = await data.getString('home.title') ?? 'Welcome';
final maxItems = await data.getInt('maxItems') ?? 20;
final enabled = await data.getBool('checkout.enabled') ?? false;
final theme = await data.getJson('theme'); // decoded JSON, or null

final checkout = await data.flag('checkout.v2', attributes: {'tier': 'gold'});
if (checkout?.variant == 'new') showNewCheckout();

final logo = await data.resource('img/logo.png'); // File, or null

final result = await data.refresh(); // RefreshResult(status, revisionId, error)
data.changes.listen((revisionId) => reload()); // null means back to the defaults`;

const store = `final store = PatchPilotStore.instance;
final update = await store.check(); // StoreUpdate(latestVersion, priority, stalenessDays), or null
if (update != null) {
  // Android: Play In-App Updates. iOS: both return false; use openStore().
  if (await store.startFlexible()) { /* later, once Play has downloaded it: */ await store.completeUpdate(); }
  // or: await store.startImmediate();
  // or: await store.openStore(); // Play listing, or the App Store page named by appStoreId in the embedded file
}`;

export default function FlutterSdkPage() {
  return (
    <DocPage href="/docs/sdk/flutter">
      <DocSection id="status" title="Status">
        <p>
          The <code>patchpilot_data</code> plugin brings <Link href="/docs/data">remote config, flags and resource files</Link> to a Flutter
          app. It calls the native SDKs: the <Link href="/docs/sdk/kotlin">Kotlin SDK</Link> on Android and the{" "}
          <Link href="/docs/sdk/swift">Swift SDK</Link> on iOS. They check every signature, target and generation; the Dart code does no
          verification and only carries values across a platform channel.
        </p>
        <p>
          It needs Flutter 3.47 or later and Dart 3.13 or later, Android minSdk 24, and iOS 16 or later with Swift Package Manager turned on
          in Flutter (the default in 3.47). The plugin has no CocoaPods podspec.
        </p>
        <Note title="Getting the plugin">
          Ask <Link href="/support">Support</Link> for access to the SDK packages and the CLI.
        </Note>
      </DocSection>

      <DocSection id="install" title="Install">
        <p>Add the plugin from a checkout of the PatchPilot source:</p>
        <CodeBlock code={pubspec} label="pubspec.yaml" />
        <p>
          On Android the plugin needs the Kotlin SDK in your local Maven repository. Publish it once, and again after it changes. The plugin
          adds <code>mavenLocal()</code> for the <code>io.github.sohantalukder</code> group only. If your <code>settings.gradle.kts</code> sets{" "}
          <code>RepositoriesMode.FAIL_ON_PROJECT_REPOS</code>, add{" "}
          <code>mavenLocal {"{ content { includeGroup(\"io.github.sohantalukder\") } }"}</code> to <code>dependencyResolutionManagement</code>{" "}
          yourself.
        </p>
        <CodeBlock code={maven} />
        <p>
          On iOS the plugin finds the Swift SDK through a relative link inside the checkout, so keep the whole checkout together. Set the
          app&apos;s iOS deployment target to 16.0 in Xcode.
        </p>
      </DocSection>

      <DocSection id="embedded-file" title="The embedded file">
        <p>
          Each platform needs its own <code>PatchPilotData.embedded.json</code>, with <code>platform</code> set to match. The fields are
          listed on the <Link href="/docs/sdk/kotlin#embedded-file">Kotlin SDK</Link> page.
        </p>
        <ul>
          <li>
            Android: <code>android/app/src/main/assets/PatchPilotData.embedded.json</code>.
          </li>
          <li>
            iOS: add <code>ios/Runner/PatchPilotData.embedded.json</code> to the Runner target in Xcode so it is copied into the app bundle.
            Putting it in the folder isn&apos;t enough.
          </li>
        </ul>
        <p>
          It doesn&apos;t go in Flutter&apos;s <code>assets:</code>, because the native SDKs read it from the native asset folder and the
          main bundle.
        </p>
      </DocSection>

      <DocSection id="api" title="Reading values">
        <CodeBlock code={use} label="dart" />
        <p>
          The native SDK starts on the first call. If the embedded file is missing or fails its checks, that call throws a{" "}
          <code>PlatformException</code>, and the next call tries again. <code>revisionId()</code> returns the active revision, or null
          while the embedded defaults are in use.
        </p>
      </DocSection>

      <DocSection id="values" title="Where values come from">
        <p>
          Getters return the value of the active signed revision, then the embedded default, then null, so your <code>??</code> default
          comes last. A signed value of another type than the getter asks for is skipped. <code>flag</code> returns null until a signed
          revision defines the flag, and flag attributes stay on the device. The app version for <code>appVersion</code> conditions is{" "}
          <code>versionName</code> on Android and <code>CFBundleShortVersionString</code> on iOS.
        </p>
      </DocSection>

      <DocSection id="refresh" title="Refresh and changes">
        <p>
          <code>refresh()</code> never throws for network or verification failures. It returns status <code>error</code> with the failure
          class, and the current values stay. Other statuses are <code>data_available</code>, <code>withdrawn</code>,{" "}
          <code>no_update</code> and <code>temporarily_unavailable</code>. Call it when it suits your app: at launch, on resume or on a
          timer.
        </p>
        <p>
          Each read of <code>changes</code> opens a new stream that starts with the current revision ID. Use{" "}
          <code>asBroadcastStream()</code> to share one.
        </p>
      </DocSection>

      <DocSection id="sessions" title="Sessions">
        <CodeBlock code={session} label="dart" />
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
          The same plugin tells the app when a newer store build is out. <code>PatchPilotStore</code> is in{" "}
          <code>package:patchpilot_data</code>; on Android it needs <code>patchpilot-store</code>, which the same{" "}
          <code>publishToMavenLocal</code> step publishes.
        </p>
        <CodeBlock code={store} label="dart" />
        <p>
          <code>check()</code> asks the delivery API&apos;s <code>POST /v1/store/check</code>. On Android it returns an update only when
          Play also offers one to this device; priority and staleness come from Play. The plugin doesn&apos;t report Play&apos;s download
          progress, so call <code>completeUpdate()</code> at a moment that suits the app, for example on the next resume. On iOS,{" "}
          <code>openStore()</code> needs <code>appStoreId</code> in the embedded file (<code>patchpilot data embed --app-store-id</code>).
          Nothing here blocks the app or forces an update; the app decides whether and when to ask.
        </p>
      </DocSection>

      <DocSection id="limits" title="Limits">
        <ul>
          <li>
            Every getter is an async platform call. Read the values you need once per screen or after a <code>changes</code> event, not in
            every <code>build</code>.
          </li>
          <li>Data is signed, not secret. Never put secrets in config.</li>
          <li>SVG resources are files. Hand them to an image decoder, never to a web view.</li>
          <li>
            On Android a getter reads twice to tell an absent key from a real value, so a refresh that switches revisions between the two
            reads can return null once.
          </li>
          <li>All Flutter engines in one process share the same data.</li>
        </ul>
      </DocSection>
    </DocPage>
  );
}
