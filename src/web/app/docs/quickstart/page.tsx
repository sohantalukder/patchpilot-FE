import Link from "next/link";

import { StepStrip, quickstartSteps } from "../../visuals/step-strip";
import { AtAGlance } from "../at-a-glance";
import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata("/docs/quickstart", "Set up PatchPilot in a bare React Native app and ship a first signed update to a test device.");

export default function QuickstartPage() {
  return (
    <DocPage href="/docs/quickstart">
      <StepStrip steps={quickstartSteps} label="From account to first update" />
      <AtAGlance
        items={[
          "You need a bare React Native 0.89.x app on the New Architecture with Hermes. Expo projects are refused.",
          "You also need an account, an organization and an API token.",
          "The examples use placeholder addresses. Replace them with the API addresses for your account.",
          "At the end, an update starts on a test device after a cold start.",
        ]}
      />

      <DocSection id="requirements" title="Before you start">
        <ul>
          <li>A bare React Native 0.89.x app on the New Architecture with Hermes. Expo projects are refused.</li>
          <li>
            A PatchPilot account, an organization and an API token: <Link href="/docs/get-started">Get started</Link> walks through all
            three.
          </li>
          <li>
            The address of the customer API (for the CLI) and of the delivery API (for devices). The examples below use placeholders for
            both.
          </li>
        </ul>
      </DocSection>

      <DocSection id="install-cli" title="1. Get the CLI">
        <p>
          Ask <Link href="/support">Support</Link> for access to the CLI. To build it from the PatchPilot source, use
          Go, which produces a single <code>patchpilot</code> binary:
        </p>
        <CodeBlock code="go build -o bin/patchpilot ./cmd/patchpilot" />
        <p>
          Check it with <code>patchpilot version</code>, which prints the version, the fingerprint schema and the supported React Native
          line.
        </p>
      </DocSection>

      <DocSection id="create-app" title="2. Create an organization and an app">
        <p>
          In the console, create an organization, then register the app in it: a name, a slug (3 to 40 lowercase letters, digits or
          hyphens) and at least one platform, with the Android package name or the iOS bundle ID. Only owners and admins can register
          apps. Every new app gets two channels, <code>production</code> (approval required, which an owner can turn off) and <code>staging</code>.
        </p>
      </DocSection>

      <DocSection id="sign-in" title="3. Sign in the CLI">
        <p>
          The CLI uses an organization API token, not your console password. An owner or admin creates one in the console under the
          organization&apos;s API tokens. For this guide it needs the scopes <code>apps:read</code>, <code>releases:write</code>,{" "}
          <code>artifacts:write</code>, <code>roots:write</code>, <code>updates:write</code> and <code>deployments:write</code>.
        </p>
        <CodeBlock code="patchpilot login --api-url https://api.example.com" />
        <p>
          Paste the token when asked (tokens start with <code>ppat_</code>; the input is visible), or pipe it in with{" "}
          <code>--token-stdin</code>. The CLI checks it against the API and saves it in your user config folder, readable only by you. In
          CI, set <code>PATCHPILOT_API_URL</code> and <code>PATCHPILOT_TOKEN</code> instead; see{" "}
          <Link href="/docs/ci">GitHub Actions</Link>.
        </p>
      </DocSection>

      <DocSection id="init" title="4. Link the project">
        <p>From the root of your React Native project:</p>
        <CodeBlock code={"patchpilot init --app <slug>\npatchpilot doctor"} />
        <p>
          <code>init</code> writes <code>patchpilot.json</code> with the app ID and slug. It holds no secrets; commit it.{" "}
          <code>doctor</code> checks your credentials, the token&apos;s scopes, the project link and each platform&apos;s runtime
          fingerprint, one line per check.
        </p>
      </DocSection>

      <DocSection id="keys" title="5. Make your keys and trust root">
        <p>
          You hold three kinds of key: a root key that lists the others, a content key that signs updates and a deployment key that signs
          rollout steps. PatchPilot only ever receives the public halves. Keep the private files out of git.
        </p>
        <CodeBlock
          code={`mkdir -p .keys && chmod 700 .keys
patchpilot keys generate --out .keys/root.pem
patchpilot keys generate --out .keys/content.pem
patchpilot keys generate --out .keys/deployment.pem

patchpilot root create --version 1 --root-key .keys/root.pem.pub \\
  --content-key .keys/content.pem.pub --deployment-key .keys/deployment.pem.pub \\
  --out .keys/root-v1.json
patchpilot sign --type root --key .keys/root.pem --in .keys/root-v1.json --out .keys/root-v1.signed.json
patchpilot root push .keys/root-v1.signed.json`}
        />
        <p>
          For a real app, use two root keys with a threshold of two and keep them offline. <Link href="/docs/signing">Signing and keys</Link>{" "}
          explains why and how to rotate.
        </p>
      </DocSection>

      <DocSection id="sdk" title="6. Add the SDK">
        <p>
          The React Native SDK&apos;s package name is <code>@sohantalukder/patchpilot-react-native</code>. Ask{" "}
          <Link href="/support">Support</Link> for access to the SDK packages. Once it is installed, run <code>pod install</code> and make the small
          native changes on the <Link href="/docs/react-native-sdk#native-setup">React Native SDK</Link> page, then call{" "}
          <code>markHealthy()</code> once your first screen works and <code>checkForUpdate()</code> at launch.
        </p>
      </DocSection>

      <DocSection id="release" title="7. Embed, build and register the store build">
        <p>
          Before every store build, write the embedded file from the same checkout you build from. Point a test build at{" "}
          <code>staging</code>:
        </p>
        <CodeBlock
          code={`patchpilot embed --platform android --delivery-url https://updates.example.com --channel staging --telemetry
# build and install the release build, then register it:
patchpilot release register --platform android --version 1.0 --build 1`}
        />
        <p>
          <code>embed</code> registers the build&apos;s native runtime and writes <code>patchpilot/android/PatchPilot.embedded.json</code>.{" "}
          <code>--telemetry</code> is optional; without it the app sends no events at all. <code>release register</code> records the
          store version and build number so the console lists the build. Repeat both with <code>--platform ios</code> for iOS.
        </p>
      </DocSection>

      <DocSection id="update" title="8. Create and sign an update">
        <p>Change some JavaScript or an image, then build the update and sign it with your content key:</p>
        <CodeBlock
          code={`patchpilot bundle --platform android
patchpilot update create --platform android \\
  --bundle build/patchpilot/android/bundle/index.android.bundle \\
  --assets build/patchpilot/android/assets --key .keys/content.pem`}
        />
        <p>
          <code>bundle</code> runs React Native&apos;s own bundler and the Hermes compiler from your project. <code>update create</code>{" "}
          uploads each file, asks the server to draft the manifest, checks that the draft matches what it uploaded and signs it. It prints
          the update ID.
        </p>
      </DocSection>

      <DocSection id="deploy" title="9. Deploy to staging">
        <CodeBlock
          code={`patchpilot deploy create --update <update id> --channel staging --max-percent 100
patchpilot deploy step <deployment id> --percent 10 --key .keys/deployment.pem`}
        />
        <p>
          <code>deploy create</code> fixes the update, the channel and the largest rollout this deployment may reach. Staging needs no
          approval. <code>deploy step</code> asks the server to prepare the next step, checks it and signs it with your deployment key.
        </p>
      </DocSection>

      <DocSection id="roll-out" title="10. Roll out">
        <p>
          Raise the rollout with further steps, for example 10, then 25, 50 and 100 percent. Raising the percentage only adds
          installations; nobody who already has the update loses it.
        </p>
        <CodeBlock code="patchpilot deploy step <deployment id> --percent 50 --key .keys/deployment.pem" />
        <p>
          A deployment to <code>production</code> waits until another member approves it in the console. See{" "}
          <Link href="/docs/rollouts">Rollouts and health</Link>.
        </p>
      </DocSection>

      <DocSection id="verify" title="11. Check on a device">
        <ol>
          <li>
            Open the app. It checks for an update and, if one is offered to this installation, downloads and verifies it. At 10 percent
            most installations are outside the rollout, so for a single test phone step staging to 100.
          </li>
          <li>Close the app fully and open it again. The update starts on this cold start.</li>
          <li>
            Once your first screen calls <code>markHealthy()</code> and the app keeps running for 5 seconds, the update becomes the one to
            keep.
          </li>
          <li>
            <code>getStatus()</code> shows what runs now, what waits, the generation and the last error. With telemetry on, the console
            shows the installation under Usage.
          </li>
        </ol>
        <p>
          To send devices back to the store bundle, prepare a withdrawal: <code>patchpilot deploy step &lt;deployment id&gt; --withdraw --key .keys/deployment.pem</code>.
        </p>
      </DocSection>
    </DocPage>
  );
}
