import Link from "next/link";

import { DocPage } from "./doc-page";
import { DocSection } from "./doc-section";
import { ArchitectureDiagram } from "../visuals/architecture-diagram";
import { AtAGlance } from "./at-a-glance";
import { docPages } from "./nav";
import { docMetadata } from "./doc-metadata";

export const metadata = docMetadata("/docs", "How PatchPilot ships signed over-the-air updates to bare React Native apps on Android and iOS.");

const pieces = [
  {
    name: "The console",
    body: "The web dashboard. You create organizations and apps there, invite members, create API tokens, approve deployments to production, watch rollouts, set guardrails and read usage and health charts. It never holds a signing key.",
  },
  {
    name: "The CLI",
    body: "The patchpilot command. It links a React Native project to an app, registers store builds, builds and uploads update bundles, and signs updates and rollout steps with keys that stay on your machine or in your CI.",
  },
  {
    name: "The React Native SDK",
    body: "Native code in your app (Kotlin and Swift, with a small TypeScript API). It asks for updates, verifies both signatures against the root in the store build, downloads and hashes every file, starts the update on the next cold start and falls back when an update does not report health.",
  },
  {
    name: "The delivery API",
    body: "The public service devices call. It answers update checks with signed documents and short-lived download links, and receives telemetry events when you have turned them on. Only signed documents change what a device runs.",
  },
];

export default function DocsOverviewPage() {
  return (
    <DocPage href="/docs">
      <AtAGlance
        items={[
          "You sign every update and every rollout step with your own keys. PatchPilot never holds them.",
          "A device installs an update only when both signatures check out against the root in its store build.",
          "Updates change JavaScript and assets only. Native code ships through the app stores.",
          "React Native 0.89.x on the New Architecture with Hermes, Android 7.0 and iOS 15.1 and later. No Expo.",
          "If an update starts and does not report that it works, the app goes back to the last good bundle.",
        ]}
      />

      <DocSection id="what-it-is" title="What PatchPilot is">
        <p>
          PatchPilot sends signed over-the-air updates of the JavaScript and assets of a bare React Native app, on Android and iOS. You
          build an update with your own tools, sign it with your own key, and roll it out to a share of installations that grows step by
          step. Every rollout step is signed too, with a second key that is also yours.
        </p>
        <p>
          A device installs an update only when both signatures check out against the trust root that shipped inside its store build, and
          only when the update was built for exactly that build&apos;s native runtime. If an update starts and does not report that it
          works, the app goes back to the last good bundle.
        </p>
        <h3>Supported today</h3>
        <ul>
          <li>React Native 0.89.x only, on the New Architecture, with Hermes.</li>
          <li>Android 7.0 (API 24) and later.</li>
          <li>iOS 15.1 and later. Tested on the iOS simulator, not on a physical iPhone.</li>
        </ul>
      </DocSection>

      <DocSection id="limits" title="What it does not do">
        <ul>
          <li>It does not support Expo. The CLI refuses Expo projects, and PatchPilot does not speak the Expo update protocol.</li>
          <li>
            It never replaces native code. Native code, native modules, permissions and React Native itself ship through the app stores.
            A native change gives the build a new runtime, and old updates are never offered to it.
          </li>
          <li>It does not get around app store review or the stores&apos; rules on downloaded code.</li>
          <li>It only reaches apps built with the PatchPilot SDK.</li>
          <li>
            Update content is protected against tampering, not hidden. Anyone who knows an app&apos;s organization and app IDs can call the
            check and download its signed content, as with other over-the-air services.
          </li>
        </ul>
      </DocSection>

      <DocSection id="how-it-fits" title="How the pieces fit">
        <ArchitectureDiagram />
        <dl>
          {pieces.map((p) => (
            <div key={p.name}>
              <dt>{p.name}</dt>
              <dd>{p.body}</dd>
            </div>
          ))}
        </dl>
        <p>A release goes through them in this order:</p>
        <ol>
          <li>
            Before each store build, <code>patchpilot embed</code> registers the build&apos;s native runtime and writes a small file into
            the app with its IDs, its channel, the delivery address and your trust root.
          </li>
          <li>
            For an update, <code>patchpilot bundle</code> compiles Hermes bytecode and assets, and <code>patchpilot update create</code>{" "}
            uploads them and signs the manifest with your content key.
          </li>
          <li>
            <code>patchpilot deploy create</code> puts the update on a channel. Production waits for another member to approve it in the
            console.
          </li>
          <li>
            Each rollout step, from a few percent to everyone, is signed with your deployment key using <code>patchpilot deploy step</code>.
          </li>
          <li>Devices check, verify both signatures, download, and switch to the update on their next cold start.</li>
        </ol>
      </DocSection>

      <DocSection id="next" title="Where to go next">
        <ul>
          {docPages.slice(1).map((p) => (
            <li key={p.href}>
              <Link href={p.href}>{p.title}</Link>: {p.summary}
            </li>
          ))}
        </ul>
      </DocSection>
    </DocPage>
  );
}
