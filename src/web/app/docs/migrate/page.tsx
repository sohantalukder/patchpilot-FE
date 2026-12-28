import Link from "next/link";

import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { Note } from "../note";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata(
  "/docs/migrate",
  "Move a bare React Native app from App Center CodePush or expo-updates to PatchPilot: concept mapping, steps, the store cut-over and what PatchPilot does not do.",
);

const mapping = [
  {
    codePush: "Deployment key (Staging, Production)",
    patchPilot: (
      <>
        A channel (<code>staging</code>, <code>production</code>) plus the app and runtime IDs, written into the store build by{" "}
        <code>patchpilot embed</code>.
      </>
    ),
  },
  {
    codePush: "Target binary version",
    patchPilot: (
      <>
        The <Link href="/docs/concepts#runtimes">runtime</Link>, a fingerprint of the native build that the CLI computes for you.
      </>
    ),
  },
  {
    codePush: <code>appcenter codepush release-react</code>,
    patchPilot: (
      <>
        <code>patchpilot bundle</code>, then <code>patchpilot update create</code>, then <code>patchpilot deploy create</code> and{" "}
        <code>patchpilot deploy step</code>.
      </>
    ),
  },
  {
    codePush: "Rollout percentage",
    patchPilot: (
      <>
        <code>--max-percent</code> on <code>deploy create</code>, then signed steps with <code>deploy step --percent</code>.
      </>
    ),
  },
  {
    codePush: <code>appcenter codepush promote</code>,
    patchPilot: (
      <>
        <code>patchpilot deploy create</code> with the same update ID on <code>production</code>. It waits for a second member&apos;s
        approval.
      </>
    ),
  },
  {
    codePush: "Disabling a release",
    patchPilot: (
      <>
        <code>patchpilot deploy pause</code>, or <code>deploy step --withdraw</code> to send devices back to the store bundle.
      </>
    ),
  },
  {
    codePush: <code>appcenter codepush rollback</code>,
    patchPilot: (
      <>
        A new deployment of the older signed update, through approval like any other. See{" "}
        <Link href="/docs/rollouts">Rollouts and health</Link>.
      </>
    ),
  },
  {
    codePush: (
      <>
        <code>codePush.sync()</code>
      </>
    ),
    patchPilot: (
      <>
        <code>checkForUpdate()</code>. It downloads and verifies an update and stages it for the next cold start.
      </>
    ),
  },
  {
    codePush: (
      <>
        <code>codePush.notifyAppReady()</code>
      </>
    ),
    patchPilot: (
      <>
        <code>markHealthy()</code>. An update that starts twice without it is set aside and the app goes back to the last good bundle.
      </>
    ),
  },
  {
    codePush: (
      <>
        <code>mandatory</code>, <code>installMode</code> (<code>IMMEDIATE</code>, <code>ON_NEXT_RESUME</code>)
      </>
    ),
    patchPilot: "No equivalent. A downloaded update always starts on the next cold start, and there is no way to force one.",
  },
  {
    codePush: "Optional code signing",
    patchPilot: (
      <>
        Required. Updates are signed with your content key and every rollout step with your deployment key. See{" "}
        <Link href="/docs/signing">Signing and keys</Link>.
      </>
    ),
  },
];

const keys = `patchpilot login --api-url https://api.example.com
patchpilot init --app <slug>
patchpilot doctor

patchpilot keys generate --out .keys/root.pem
patchpilot keys generate --out .keys/content.pem
patchpilot keys generate --out .keys/deployment.pem
patchpilot root create --version 1 --root-key .keys/root.pem.pub \\
  --content-key .keys/content.pem.pub --deployment-key .keys/deployment.pem.pub \\
  --out .keys/root-v1.json
patchpilot sign --type root --key .keys/root.pem --in .keys/root-v1.json --out .keys/root-v1.signed.json
patchpilot root push .keys/root-v1.signed.json`;

const embed = `patchpilot embed --platform android --delivery-url https://updates.example.com --channel production
patchpilot embed --platform ios --delivery-url https://updates.example.com --channel production
# build both store builds, then register each one:
patchpilot release register --platform android --version 2.0.0 --build 120
patchpilot release register --platform ios --version 2.0.0 --build 120`;

const ota = `patchpilot bundle --platform android
patchpilot update create --platform android \\
  --bundle build/patchpilot/android/bundle/index.android.bundle \\
  --assets build/patchpilot/android/assets --key .keys/content.pem
patchpilot deploy create --update <update id> --channel production --max-percent 100
patchpilot deploy step <deployment id> --percent 10 --key .keys/deployment.pem`;

export default function MigratePage() {
  return (
    <DocPage href="/docs/migrate">
      <Note tone="caution" title="Use test keys first">
        Try the move on a test build with test keys before you switch an app your users run.
      </Note>

      <DocSection id="before-you-start" title="Before you start">
        <p>PatchPilot serves bare React Native apps only. Check your app against these first:</p>
        <ul>
          <li>React Native 0.89.x on the New Architecture, with Hermes.</li>
          <li>
            No <code>expo</code> or <code>expo-updates</code> package and no <code>expo</code> key in <code>app.json</code>. The CLI
            refuses Expo projects, so an app that needs other Expo modules can&apos;t move.
          </li>
        </ul>
        <p>
          You will ship one store release to switch over. Over-the-air updates can&apos;t replace the update library itself, because that
          is native code.
        </p>
      </DocSection>

      <DocSection id="codepush-mapping" title="CodePush concepts in PatchPilot">
        <p>
          App Center, and the CodePush service in it, was retired on 31 March 2025 (
          <a href="https://learn.microsoft.com/en-us/appcenter/retirement" rel="noreferrer">
            Microsoft&apos;s notice
          </a>
          ). Here is where each CodePush idea you used lands:
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">CodePush</th>
                <th scope="col">PatchPilot</th>
              </tr>
            </thead>
            <tbody>
              {mapping.map((m, i) => (
                <tr key={i}>
                  <td>{m.codePush}</td>
                  <td>{m.patchPilot}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      <DocSection id="codepush-steps" title="Move from CodePush">
        <ol>
          <li>
            In the console, create the organization and register the app, then create an API token. The{" "}
            <Link href="/docs/quickstart">Quickstart</Link> lists the scopes it needs.
          </li>
          <li>Sign in the CLI, link the project and make your keys and trust root:</li>
        </ol>
        <CodeBlock code={keys} />
        <ol start={3}>
          <li>
            Remove <code>react-native-code-push</code>: uninstall the package, drop the <code>codePush()</code> wrapper and any{" "}
            <code>sync()</code> calls, remove its bundle hooks from <code>MainApplication</code> and <code>AppDelegate</code>, and delete
            the CodePush deployment keys from your Android resources and <code>Info.plist</code>.
          </li>
          <li>
            Add the PatchPilot SDK and make its native changes, as on the{" "}
            <Link href="/docs/react-native-sdk#native-setup">React Native SDK</Link> page. Call <code>markHealthy()</code> once your first
            screen works and <code>checkForUpdate()</code> at launch.
          </li>
          <li>Embed, build and register the store builds:</li>
        </ol>
        <CodeBlock code={embed} />
        <ol start={6}>
          <li>Ship those builds through the App Store and Google Play.</li>
          <li>From then on, send JavaScript and asset changes over the air:</li>
        </ol>
        <CodeBlock code={ota} />
        <p>
          The first update must be built for the runtime of the new store build. Updates made before the switch don&apos;t carry over.
        </p>
      </DocSection>

      <DocSection id="cut-over" title="What your users see during the cut-over">
        <p>
          Devices on the old store build keep running the CodePush bundle they already have. They reach PatchPilot only after they install
          the new build from the store. With App Center retired, those devices get no further CodePush updates unless you run{" "}
          <a href="https://github.com/microsoft/code-push-server" rel="noreferrer">
            Microsoft&apos;s standalone CodePush server
          </a>{" "}
          yourself.
        </p>
        <p>
          On the new build, the app starts with the bundle inside it, then picks up PatchPilot updates on later cold starts. Users on old
          builds move over as fast as they update from the store, so expect both paths for a while.
        </p>
      </DocSection>

      <DocSection id="expo-updates" title="Move from expo-updates in a bare app">
        <p>
          PatchPilot has no Expo dependency and does not speak Expo&apos;s update protocol. To move a bare app off{" "}
          <code>expo-updates</code>:
        </p>
        <ol>
          <li>
            Uninstall <code>expo-updates</code> and <code>expo</code>, remove the <code>expo</code> key from <code>app.json</code>, and undo
            the native changes <code>expo-updates</code> made to your Android and iOS projects.
          </li>
          <li>
            Follow the CodePush steps above from step 1, skipping the CodePush removal. The CLI refuses the project while any of the
            Expo markers remain.
          </li>
        </ol>
        <p>The cut-over works the same way: devices on the old store build keep their Expo update until they install the new build.</p>
        <Note tone="caution" title="Expo managed and CNG apps are not supported">
          Apps that use Expo&apos;s managed workflow or Continuous Native Generation can&apos;t use PatchPilot. Expo is out of scope for
          PatchPilot.
        </Note>
      </DocSection>

      <DocSection id="what-is-missing" title="What PatchPilot does not do">
        <ul>
          <li>
            No diff or patch updates. Every update carries the whole Hermes bytecode bundle. Unchanged asset files are not uploaded to
            the server again.
          </li>
          <li>No mandatory updates and no immediate restart. An update starts on the next cold start.</li>
          <li>
            Only Hermes bytecode. Plain JavaScript bundles are refused, so apps on JavaScriptCore or the old architecture can&apos;t
            move.
          </li>
        </ul>
      </DocSection>
    </DocPage>
  );
}
