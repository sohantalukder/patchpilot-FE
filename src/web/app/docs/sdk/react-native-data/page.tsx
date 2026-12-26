import type { Metadata } from "next";
import Link from "next/link";

import { CodeBlock } from "../../code-block";
import { DocPage } from "../../doc-page";
import { DocSection } from "../../doc-section";
import { Note } from "../../note";

export const metadata: Metadata = {
  title: "React Native data SDK · PatchPilot docs",
  description: "Read signed remote config, feature flags and resource files in a bare React Native app with the PatchPilot data TurboModule.",
};

const npm = `npm install ../patchpilot-BE/sdk/react-native-data`;

const maven = `cd patchpilot-BE/sdk/kotlin
ANDROID_HOME=~/Library/Android/sdk ./gradlew publishToMavenLocal`;

const gradle = `// android/build.gradle
allprojects {
    repositories {
        mavenLocal { content { includeGroup("io.github.sohantalukder") } }
    }
}`;

const podfile = `platform :ios, '16.0'

target 'MyApp' do
  # ...
  pod 'PatchPilotData', :path => '../../patchpilot-BE/sdk/swift'
end`;

const embed = `patchpilot data embed --schema main@1 --platform android --delivery-url https://updates.example.com \\
  --out android/app/src/main/assets/PatchPilotData.embedded.json
patchpilot data embed --schema main@1 --platform ios --delivery-url https://updates.example.com \\
  --out ios/MyApp/PatchPilotData.embedded.json`;

const use = `import * as PatchPilotData from "@sohantalukder/patchpilot-react-native-data";

const title = (await PatchPilotData.getString("home.title")) ?? "Welcome";
const banner = await PatchPilotData.flag("new-banner", { tier: "gold" });
const logo = await PatchPilotData.resource("img/logo.png"); // a local file path, or null

const sub = PatchPilotData.addChangeListener((revisionId) => {
  // new values are active; read them again
});
await PatchPilotData.refresh();
sub.remove();`;

const functions = [
  { f: "getBool, getInt, getDouble, getString(key)", r: "The value of that type, or null." },
  { f: "getJson(key)", r: "The decoded value of a json key, or null." },
  { f: "flag(key, attributes?)", r: "{ variant, value }, or null while no signed revision defines the flag. Attributes never leave the device." },
  { f: "resource(path)", r: "The local file path of a resource of the active revision, or null." },
  { f: "revisionId()", r: "The active revision ID, or null while the embedded defaults are in use." },
  {
    f: "refresh()",
    r: "{ status, revisionId, error }. Status is data_available, withdrawn, no_update, temporarily_unavailable or error. It never rejects for network or verification failures, and a failed refresh keeps the current values.",
  },
  { f: "addChangeListener(fn)", r: "A subscription; fn gets the revision ID after each switch. Call remove() on it to stop listening." },
];

export default function ReactNativeDataSdkPage() {
  return (
    <DocPage href="/docs/sdk/react-native-data">
      <DocSection id="status" title="Status">
        <p>
          <code>@sohantalukder/patchpilot-react-native-data</code> 0.1.0 brings <Link href="/docs/data">remote config, flags and resource
          files</Link> to a bare React Native app. It is a TurboModule over the native SDKs: the <Link href="/docs/sdk/kotlin">Kotlin SDK</Link>{" "}
          on Android and the <Link href="/docs/sdk/swift">Swift SDK</Link> on iOS. They check every signature, target and generation; the
          JavaScript code does no verification and no cryptography.
        </p>
        <p>
          It is a separate package from the <Link href="/docs/react-native-sdk">React Native SDK</Link> for over-the-air updates, so an app
          can use either one without the other. It needs React Native 0.89.x on the New Architecture, Android minSdk 24, and iOS 16 or later
          through CocoaPods. Expo isn&apos;t supported.
        </p>
        <Note title="Not published yet">
          The package and the native SDKs aren&apos;t on npm, Maven Central or the CocoaPods trunk, and the data protocol hasn&apos;t had its
          independent security review. Don&apos;t ship it in a production app before that review.
        </Note>
      </DocSection>

      <DocSection id="install" title="Install">
        <p>Add the package from a checkout of the PatchPilot source:</p>
        <CodeBlock code={npm} />
        <p>
          On Android, the module reads the Kotlin SDK <code>io.github.sohantalukder:patchpilot-data:0.1.0</code> from your local Maven
          repository, for the <code>io.github.sohantalukder</code> group only. Publish it once, and again after it changes:
        </p>
        <CodeBlock code={maven} />
        <p>The app resolves that library too, so give every Android project the same repository:</p>
        <CodeBlock code={gradle} label="Gradle" />
        <p>
          On iOS, CocoaPods can&apos;t depend on a Swift package, so <code>sdk/swift</code> carries a local podspec that compiles the same
          Swift sources. Add it inside your app target in <code>ios/Podfile</code>. The SDK needs iOS 16 and a React Native 0.89 template
          sets 15.1, so raise the Podfile&apos;s platform and the app target&apos;s deployment target too. Then run{" "}
          <code>pod install</code>.
        </p>
        <CodeBlock code={podfile} label="Podfile" />
      </DocSection>

      <DocSection id="embedded-file" title="The embedded file">
        <p>
          Before every store build, write <code>PatchPilotData.embedded.json</code> for each platform with the CLI. The app uses the defaults
          in it until a signed revision is active.
        </p>
        <CodeBlock code={embed} />
        <ul>
          <li>
            Android: <code>android/app/src/main/assets/PatchPilotData.embedded.json</code>, an Android asset.
          </li>
          <li>
            iOS: <code>ios/&lt;AppName&gt;/PatchPilotData.embedded.json</code>, added to the app target in Xcode so it is copied into the
            app bundle.
          </li>
        </ul>
        <p>
          The fields are listed on the <Link href="/docs/sdk/kotlin#embedded-file">Kotlin SDK</Link> page. It is a different file from the
          one the over-the-air SDK embeds.
        </p>
      </DocSection>

      <DocSection id="api" title="Reading values">
        <CodeBlock code={use} label="TypeScript" />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Function</th>
                <th scope="col">Returns</th>
              </tr>
            </thead>
            <tbody>
              {functions.map((x) => (
                <tr key={x.f}>
                  <td>
                    <code>{x.f}</code>
                  </td>
                  <td>{x.r}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Each getter reads one snapshot on the native side, so a refresh between two calls can&apos;t hand you values from two revisions in
          one answer. Two separate calls can still straddle a switch; read again after the change event if that matters.
        </p>
        <p>
          The first call reads the embedded file and starts the native SDK. If the file is missing or invalid, calls reject with code{" "}
          <code>patchpilot_data</code>.
        </p>
      </DocSection>

      <DocSection id="limits" title="Limits">
        <ul>
          <li>Data is signed, not secret. Never put secrets in config.</li>
          <li>
            <code>getInt</code> returns a JavaScript number, so integers beyond 2<sup>53</sup> lose precision.
          </li>
          <li>SVG resources are files. Show them with an image component, never a web view.</li>
          <li>
            The module has run in the bare React Native sample on the Android emulator and the iOS simulator, but not yet on a physical
            device.
          </li>
        </ul>
      </DocSection>
    </DocPage>
  );
}
