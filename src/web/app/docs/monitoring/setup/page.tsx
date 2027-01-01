import Link from "next/link";

import { CodeBlock } from "../../code-block";
import { DocPage } from "../../doc-page";
import { DocSection } from "../../doc-section";
import { Note } from "../../note";
import { docMetadata } from "../../doc-metadata";

export const metadata = docMetadata(
  "/docs/monitoring/setup",
  "Install the PatchPilot monitor SDK in a React Native, Flutter, Android or iOS app: the embedded file, start, consent, logs, errors, HTTP tracing and a test error.",
);

const embed = `patchpilot monitor embed --platform <android|ios> --ingest-url <url> [--channel production]
                         [--allow-screenshot] [--allow-video] [--allow-taps] [--out <file>] [--dir <path>]`;

const mavenLocal = `cd patchpilot-BE/sdk/kotlin
ANDROID_HOME=~/Library/Android/sdk ./gradlew :patchpilot-monitor:publishToMavenLocal`;

const rnInstall = `npm install ../patchpilot-BE/sdk/react-native-monitor`;

const rnGradle = `// android/build.gradle
allprojects {
    repositories {
        mavenLocal { content { includeGroup("io.github.sohantalukder") } }
    }
}`;

const rnPod = `# ios/Podfile
platform :ios, '16.0'
pod 'PatchPilotMonitor', :path => '../../patchpilot-BE/sdk/swift'`;

const rnUse = `import { Monitor } from "@sohantalukder/patchpilot-react-native-monitor";

Monitor.start();                       // once, at the top of index.js
Monitor.setConsent("granted");         // or "pending" (the default) or "refused"
Monitor.log.warning("Cart was empty at checkout", { cartId });
Monitor.addStep("Tapped Pay");
Monitor.captureError(error);
Monitor.setUser("u-4821");
Monitor.sendTestError();`;

const flutterInstall = `dependencies:
  patchpilot_monitor:
    path: ../patchpilot-BE/sdk/flutter/patchpilot_monitor`;

const flutterUse = `import 'package:patchpilot_monitor/patchpilot_monitor.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Monitor.start(appPackage: 'my_app'); // false: no embedded file, debug build, or start-up crash loop
  runApp(MaterialApp(navigatorObservers: [Monitor.navigatorObserver], home: const Home()));
}

Monitor.setConsent(Consent.granted);      // or Consent.pending (default) or Consent.refused
Monitor.log.warning('Cart was empty at checkout', {'cartId': id});
Monitor.addStep('Tapped Pay');
Monitor.addScreen('Checkout');
try { ... } catch (e, stack) { Monitor.captureError(e, stack); }
Monitor.setUser('u-4821');                // null clears it
Monitor.sendTestError();                  // shows up in the console's setup checklist
Monitor.flush();`;

const flutterHttp = `class MonitoredClient extends http.BaseClient {
  MonitoredClient(this._inner);
  final http.Client _inner;

  @override
  Future<http.StreamedResponse> send(http.BaseRequest request) async {
    final start = DateTime.now();
    try {
      final res = await _inner.send(request);
      unawaited(Monitor.recordHttp(request.method, request.url, status: res.statusCode, start: start, duration: DateTime.now().difference(start)));
      return res;
    } on TimeoutException {
      unawaited(Monitor.recordHttp(request.method, request.url, start: start, duration: DateTime.now().difference(start), failure: 'timeout'));
      rethrow;
    } catch (_) {
      unawaited(Monitor.recordHttp(request.method, request.url, start: start, duration: DateTime.now().difference(start), failure: 'error'));
      rethrow;
    }
  }
}`;

const kotlinInstall = `// settings.gradle.kts
dependencyResolutionManagement {
    repositories { mavenLocal(); google(); mavenCentral() }
}

// app/build.gradle.kts
dependencies {
    implementation("io.github.sohantalukder:patchpilot-monitor:0.1.0")
}`;

const kotlinUse = `// Application.onCreate
PatchPilotMonitor.start(this)
PatchPilotMonitor.setConsent(Consent.GRANTED)
PatchPilotMonitor.log(Severity.WARNING, "Cart was empty at checkout", mapOf("cartId" to id))
PatchPilotMonitor.addStep("Tapped Pay")
PatchPilotMonitor.captureError(e)
PatchPilotMonitor.sendTestError()   // shows up in the console's setup checklist
PatchPilotMonitor.deleteData()      // a user asked to delete their data`;

const kotlinHttp = `class PatchPilotInterceptor : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val req = chain.request()
        val start = System.currentTimeMillis()
        try {
            val res = chain.proceed(req)
            PatchPilotMonitor.recordHttp(req.method, req.url.host, req.url.encodedPath, res.code, start, System.currentTimeMillis() - start)
            return res
        } catch (e: IOException) {
            val failure = if (e is InterruptedIOException) "timeout" else if (chain.call().isCanceled()) "cancelled" else "error"
            PatchPilotMonitor.recordHttp(req.method, req.url.host, req.url.encodedPath, null, start, System.currentTimeMillis() - start, failure)
            throw e
        }
    }
}`;

const swiftInstall = `# Swift Package Manager: File > Add Package Dependencies > Add Local, pick patchpilot-BE/sdk/swift,
# then add the PatchPilotMonitor library to the app target.

# CocoaPods
pod 'PatchPilotMonitor', :path => '../patchpilot-BE/sdk/swift'`;

const swiftUse = `import PatchPilotMonitor

// application(_:didFinishLaunchingWithOptions:)
#if DEBUG
PatchPilotMonitor.start(options: MonitorOptions(debugBuild: true))   // sends nothing unless sendDebug is also true
#else
PatchPilotMonitor.start()
#endif
PatchPilotMonitor.setConsent(.granted)
PatchPilotMonitor.log(.warning, "Cart was empty at checkout", attributes: ["cartId": id])
PatchPilotMonitor.captureError(error)

// HTTP timing: use this in place of URLSession.shared.data(for:)
let (data, response) = try await PatchPilotMonitor.data(for: request)`;

const more = [
  { call: "addScreen(name)", about: "Starts a screen: a step, and the screen load trace when tracing is on. Flutter does it for you with Monitor.navigatorObserver." },
  { call: "addTap(target)", about: "A tap step, sent only when the build allows taps. Pass a label you chose, never text the user typed." },
  { call: "captureMessage(message, level)", about: "An issue from a message instead of an exception, for things that are wrong without throwing." },
  { call: "setExtra(key, value)", about: "Extra data sent with later errors; up to 20 keys." },
  { call: "addAttachment(name, bytes, contentType)", about: "A small file (up to 256 KiB) sent with the next error; up to 3." },
  { call: "increment, distribution, gauge", about: "Custom metrics; see Performance and logs." },
  { call: "captureFeedback(message, name, email, errorId)", about: "A message from the user; lastErrorId() links it to the last error." },
  { call: "startCapture(), stopCapture()", about: "Screenshots, frames and replay for the screens in between, when the build, the console and consent allow them." },
  { call: "setUser(id)", about: "Your user ID, stored only as a keyed hash. Pass null to clear it." },
  { call: "flush(), deleteData()", about: "Send the queue now; delete this installation's data on the server and start a new installation ID." },
];

export default function MonitoringSetupPage() {
  return (
    <DocPage href="/docs/monitoring/setup">
      <DocSection id="before" title="Before you start">
        <ol>
          <li>
            Open the app in the console, go to Stability and turn monitoring on. Until you do, the server accepts nothing from the app.
          </li>
          <li>
            Write the embedded file with the CLI and ship it in the app. It names the app, the platform, the channel and the ingest address,
            and which capture options this build allows. It holds no secret.
          </li>
          <li>Add the SDK, start it at launch and set consent.</li>
          <li>Send a test error. The setup checklist in the console ticks off the SDK, consent and the test error as they arrive.</li>
        </ol>
        <Note title="Getting the SDK">
          The monitor SDKs are version 0.1.0. Ask <Link href="/support">Support</Link> for the packages; the install steps below use a checkout
          of the PatchPilot source.
        </Note>
      </DocSection>

      <DocSection id="embedded-file" title="The embedded file">
        <CodeBlock code={embed} />
        <p>
          It writes <code>PatchPilotMonitor.embedded.json</code>, by default to <code>patchpilot/&lt;platform&gt;/</code>. The ingest address must
          be https, or http to the device&apos;s own loopback for local testing. <code>--allow-screenshot</code>, <code>--allow-video</code> and{" "}
          <code>--allow-taps</code> let this build capture them if the console and the user also allow it; without the flags it never can.
          Without the file, <code>start</code> returns false and every other call does nothing.
        </p>
      </DocSection>

      <DocSection id="consent" title="Consent and debug builds">
        <p>
          Consent starts as <em>pending</em>: the SDK keeps records on the device for up to 7 days and sends none of them. <em>Granted</em> sends
          them. <em>Refused</em> deletes the queue and collects nothing more. The SDK saves the choice, so set it once after you ask the user, and
          again if they change their mind.
        </p>
        <p>
          Debug builds send nothing unless you pass <code>sendDebug</code>. If the SDK crashes during its own start-up three launches in a row, it
          turns itself off.
        </p>
      </DocSection>

      <DocSection id="react-native" title="React Native">
        <p>
          <code>@sohantalukder/patchpilot-react-native-monitor</code> supports React Native 0.89 with the New Architecture. It uses the Kotlin
          core on Android (from the local Maven repository) and the Swift core on iOS (through CocoaPods).
        </p>
        <CodeBlock code={rnInstall} />
        <CodeBlock code={mavenLocal} />
        <CodeBlock code={rnGradle} label="Gradle" />
        <CodeBlock code={rnPod} label="Podfile" />
        <p>
          Put the embedded file in <code>android/app/src/main/assets/</code> and in the iOS app target. Then start it at the top of{" "}
          <code>index.js</code>:
        </p>
        <CodeBlock code={rnUse} label="TypeScript" />
        <p>
          It catches JavaScript errors through the global handler and, in release builds, unhandled promise rejections. It records which bundle
          ran, the store bundle or a PatchPilot update, so stack traces match the right source map. <code>Monitor.fetch</code> works like{" "}
          <code>fetch</code> and records the call&apos;s timing.
        </p>
      </DocSection>

      <DocSection id="flutter" title="Flutter">
        <p>
          <code>patchpilot_monitor</code> needs Flutter 3.47 and Dart 3.13. It uses the Kotlin core on Android and the Swift core on iOS through
          Swift Package Manager.
        </p>
        <CodeBlock code={flutterInstall} label="pubspec.yaml" />
        <CodeBlock code={mavenLocal} />
        <p>
          Write the embedded file with <code>--out android/app/src/main/assets/PatchPilotMonitor.embedded.json</code> and{" "}
          <code>--out ios/Runner/PatchPilotMonitor.embedded.json</code>, and add the iOS one to the Runner target. It doesn&apos;t go in
          Flutter&apos;s <code>assets</code>.
        </p>
        <CodeBlock code={flutterUse} label="Dart" />
        <p>
          It catches Flutter framework errors, platform dispatcher errors and errors in the root isolate. Wrap the app in{" "}
          <code>MonitorScreen</code> (<code>builder: (context, child) =&gt; MonitorScreen(child: child!)</code>) for screenshots and replay, and
          use <code>MonitorMask</code> and <code>MonitorUnmask</code> around widgets. For HTTP timing, wrap your client:
        </p>
        <CodeBlock code={flutterHttp} label="Dart" />
      </DocSection>

      <DocSection id="android" title="Android (Kotlin)">
        <p>
          <code>io.github.sohantalukder:patchpilot-monitor</code> needs minSdk 24 (or any JVM 17) and has no dependencies. Publish it to the
          local Maven repository as above, then:
        </p>
        <CodeBlock code={kotlinInstall} label="Gradle (Kotlin DSL)" />
        <p>
          Put the embedded file in <code>src/main/assets/</code> and start the SDK in <code>Application.onCreate</code>:
        </p>
        <CodeBlock code={kotlinUse} label="Kotlin" />
        <p>
          <code>MonitorOptions</code> takes <code>sendDebug</code>, <code>appPackage</code> (your package, to tell your frames from library
          frames), <code>nativeScreenshots</code>, <code>nativeFrames</code> and <code>accessibilityContext</code>. It catches uncaught
          exceptions, and on Android 11 and later reads the OS&apos;s exit records at the next start for ANRs and, on Android 12 and later,
          native crashes. <code>mask(view)</code> and <code>unmask(view)</code> control screenshots. For OkHttp timing, add an interceptor:
        </p>
        <CodeBlock code={kotlinHttp} label="Kotlin" />
      </DocSection>

      <DocSection id="ios" title="iOS (Swift)">
        <p>
          <code>PatchPilotMonitor</code> is a library in the PatchPilot Swift package and needs iOS 16. Add the embedded file to the app
          target&apos;s resources.
        </p>
        <CodeBlock code={swiftInstall} />
        <CodeBlock code={swiftUse} label="Swift" />
        <p>
          iOS can&apos;t tell a debug build from inside a library, so pass <code>debugBuild</code> yourself. Crashes and hangs come from
          MetricKit (iOS 14 and later) and arrive at a later launch; the SDK installs no signal handlers, so it sits fine next to other crash
          reporters. <code>mask(_:)</code> and <code>unmask(_:)</code> control screenshots.
        </p>
      </DocSection>

      <DocSection id="calls" title="Other calls">
        <p>Every platform has these, with the platform&apos;s own naming:</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Call</th>
                <th scope="col">What it does</th>
              </tr>
            </thead>
            <tbody>
              {more.map((m) => (
                <tr key={m.call}>
                  <td>
                    <code>{m.call}</code>
                  </td>
                  <td>{m.about}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Flutter also has <code>showMonitorFeedback(context)</code>, a ready-made feedback dialog. Next:{" "}
          <Link href="/docs/monitoring/symbols">make stack traces readable</Link>.
        </p>
      </DocSection>
    </DocPage>
  );
}
