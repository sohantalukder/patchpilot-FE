import Link from "next/link";

import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata(
  "/docs/faq",
  "Answers about store rules, what an update can change, offline devices, signing, device data, cost, Expo, Flutter and native apps, self-hosting and readiness.",
);

export default function FaqPage() {
  return (
    <DocPage href="/docs/faq">
      <DocSection id="store-rules" title="Do Apple and Google allow over-the-air updates?">
        <p>
          Both stores let an app download interpreted code within limits. The update must not change what the app is for or add features
          that would need review. PatchPilot ships Hermes bytecode, which the Hermes interpreter runs. We read that as interpreted code
          under both stores&apos; rules; that reading hasn&apos;t had an independent review, and the stores decide. PatchPilot does not get around store review, and staying within the rules is
          up to you. <Link href="/docs/store-policy">App Store and Google Play rules</Link> covers what each store allows.
        </p>
      </DocSection>

      <DocSection id="what-changes" title="What can an update change?">
        <p>
          The JavaScript bundle, compiled to Hermes bytecode, and the assets that ship with it. Native code, native modules, permissions and
          the React Native version need a store release. A native change gives the build a new runtime, and updates built for the old
          runtime are never offered to it.
        </p>
      </DocSection>

      <DocSection id="offline" title="What happens offline, or if a download fails?">
        <p>
          The app keeps running what it has. A download that fails is dropped, and the device tries again on its next update check. A
          downloaded update only starts on the next cold start, never under a running app. If it starts twice without being confirmed
          healthy, the app goes back to its last good bundle. See{" "}
          <Link href="/docs/react-native-sdk#health-window">The health window</Link> and{" "}
          <Link href="/docs/react-native-sdk#fallback">Fallback and quarantine</Link>.
        </p>
      </DocSection>

      <DocSection id="who-publishes" title="Who can publish an update?">
        <p>
          Only someone holding your keys. An update is signed with your content key and every rollout step with your deployment key. Both
          stay on your machines or in your CI. PatchPilot holds neither, its signing endpoints refuse any request that contains a private key, and its staff
          tools cannot create or publish deployments. On production, a second member of your organization must also approve the
          deployment. See <Link href="/docs/signing">Signing and keys</Link>.
        </p>
      </DocSection>

      <DocSection id="device-data" title="What does PatchPilot collect from devices?">
        <p>
          Each update check sends the app&apos;s organization and app IDs, the platform, runtime and channel, a random installation ID and
          what the device already accepted. The installation ID is made by the app and changes when the app is reinstalled.
        </p>
        <p>
          Events are off unless you embed the build with <code>--telemetry</code>, and your app can turn them off at run time. With them on,
          the SDK reports cold starts and each update&apos;s download, first start, health or rollback. A batch can also carry the OS
          version, cut to major and minor, and the SDK version. There is no device model, advertising ID, IP address, user data, log or
          stack trace, and the server stores no client address with events.
        </p>
        <p>
          The server looks up each batch&apos;s country from the connection address, keeps the two-letter code and drops the address. It is
          on by default, and an owner or admin can turn it off per app. Apps that use only the data SDKs send nothing until the app calls{" "}
          <code>reportSession()</code>, which sends one session event per launch with the installation ID, OS version, SDK version and app
          version.
        </p>
        <p>
          Raw events are deleted 90 days after they arrive. An owner or admin can delete one installation&apos;s events sooner. PatchPilot
          staff see platform-wide totals only. See <Link href="/docs/react-native-sdk#telemetry">Telemetry</Link>.
        </p>
      </DocSection>

      <DocSection id="cost" title="What does it cost?">
        <p>
          Each plan includes a number of healthy activations a month, along with apps and seats. A healthy activation is one installation
          confirming one update as healthy, counted once per update. Downloads, checks, failed starts and rollbacks are not counted. {" "}
          <Link href="/docs/billing">Plans and billing</Link> has the plans and their limits.
        </p>
      </DocSection>

      <DocSection id="expo" title="Does it work with Expo?">
        <p>
          No. PatchPilot supports bare React Native only. The CLI refuses Expo projects, PatchPilot has no Expo dependency, and it does not
          speak the Expo update protocol.
        </p>
      </DocSection>

      <DocSection id="other-frameworks" title="What about Flutter, Kotlin, Swift and Kotlin Multiplatform?">
        <p>
          For these, PatchPilot delivers data only: signed remote config, feature flags and resource files. It does not push code to them.
          See <Link href="/docs/data">Remote config and flags</Link> and the SDK pages for{" "}
          <Link href="/docs/sdk/flutter">Flutter</Link>, <Link href="/docs/sdk/kotlin">Kotlin</Link>,{" "}
          <Link href="/docs/sdk/swift">Swift</Link> and <Link href="/docs/sdk/kmp">Kotlin Multiplatform</Link>. Store releases work for
          every supported framework; see <Link href="/docs/store-releases">Store releases</Link>.
        </p>
      </DocSection>

      <DocSection id="self-host" title="Can I self-host it?">
        <p>
          Not today. The backend can run as a single deployment unit, which is how PatchPilot runs it, but that unit is not offered to
          customers to run themselves.
        </p>
      </DocSection>

      <DocSection id="contact" title="How do I reach you without an account?">
        <p>
          Use the <Link href="/support#contact-form">contact form</Link>. Confirm your email address from the link we send, and the team replies by email.
          With an account, open a ticket in the console instead (<Link href="/docs/support">Support</Link>).
        </p>
      </DocSection>
    </DocPage>
  );
}
