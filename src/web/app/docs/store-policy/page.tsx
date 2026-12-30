import Link from "next/link";

import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { Note } from "../note";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata(
  "/docs/store-policy",
  "Apple's license agreement §3.3.1(B), App Review Guideline 2.5.2 and Google Play's executable code rule, and what an over-the-air update may change.",
);

const dpla = "https://developer.apple.com/programs/apple-developer-program-license-agreement/#b331";
const guidelines = "https://developer.apple.com/app-store/review/guidelines/#2.5.2";
const play = "https://support.google.com/googleplay/android-developer/answer/9888379";

const changes = [
  { change: "Bug fixes in JavaScript", path: "Over the air" },
  { change: "Text, copy and translations", path: "Over the air" },
  { change: "Layout, styling and images", path: "Over the air" },
  { change: "Screen logic and flows inside the features the app already advertises", path: "Over the air" },
  { change: "Native code in Kotlin, Java, Swift, Objective-C or C++", path: "Store release" },
  { change: "A new native module or native dependency", path: "Store release" },
  { change: "A new permission or entitlement", path: "Store release" },
  { change: "A React Native or Hermes upgrade", path: "Store release" },
  { change: "A new feature outside the app's advertised purpose, or a different purpose", path: "Store release, and review" },
];

export default function StorePolicyPage() {
  return (
    <DocPage href="/docs/store-policy">
      <Note tone="caution" title="This is not legal advice">
        This page explains how we read the store rules. Apple and Google decide what their rules mean and can reject or remove an app.
        Read the rules yourself, and ask your own counsel if you are unsure.
      </Note>

      <DocSection id="apple" title="Apple">
        <p>
          The Apple Developer Program License Agreement, section 3.3.1(B) on executable code, says an app may not download or install
          executable code, except:
        </p>
        <blockquote>
          <p>
            &quot;Interpreted code may be downloaded to an Application but only so long as such code: (a) does not change the primary
            purpose of the Application by providing features or functionality that are inconsistent with the intended and advertised
            purpose of the Application (b) does not bypass signing, sandbox, or other security features of the OS; and (c) for
            Applications distributed on the App Store, does not create a store or storefront for other Applications.&quot;
          </p>
        </blockquote>
        <p>
          Source:{" "}
          <a href={dpla} rel="noreferrer">
            Apple Developer Program License Agreement
          </a>
          , quoted as published in December 2026.
        </p>
        <p>App Review Guideline 2.5.2 says:</p>
        <blockquote>
          <p>
            &quot;Apps should be self-contained in their bundles, and may not read or write data outside the designated container area,
            nor may they download, install, or execute code which introduces or changes features or functionality of the app, including
            other apps.&quot;
          </p>
        </blockquote>
        <p>
          Source:{" "}
          <a href={guidelines} rel="noreferrer">
            App Review Guidelines
          </a>
          . The guideline goes on with a narrow exception for educational apps that teach programming.
        </p>
        <p>
          We read an update to a React Native app&apos;s JavaScript as interpreted code under 3.3.1(B). It has to stay inside the purpose
          you submitted for review, and it should not add features that review never saw.
        </p>
      </DocSection>

      <DocSection id="google" title="Google Play">
        <p>
          Google Play&apos;s{" "}
          <a href={play} rel="noreferrer">
            Device and Network Abuse policy
          </a>{" "}
          says an app may not update itself outside Google Play&apos;s update mechanism, and:
        </p>
        <blockquote>
          <p>
            &quot;Likewise, an app may not download executable code (such as dex, JAR, .so files) from a source other than Google Play.
            This restriction does not apply to code that runs in a virtual machine or an interpreter where either provides indirect
            access to Android APIs (such as JavaScript in a webview or browser).&quot;
          </p>
        </blockquote>
        <p>
          The same policy adds that interpreted code loaded at run time, such as JavaScript, must not allow potential violations of
          Google Play policies.
        </p>
        <p>
          Google&apos;s example names JavaScript in a webview or a browser. It does not mention React Native. PatchPilot ships Hermes
          bytecode, which the Hermes interpreter runs. We read that as interpreted code under both stores&apos; rules. That reading
          hasn&apos;t had an independent review, and the stores decide.
        </p>
      </DocSection>

      <DocSection id="what-may-change" title="What an update may change">
        <p>
          Keep an over-the-air update to JavaScript and assets that work within the purpose and features your store listing describes.
          Anything that changes native code, permissions or what the app is for goes through a store release.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Change</th>
                <th scope="col">How to ship it</th>
              </tr>
            </thead>
            <tbody>
              {changes.map((c) => (
                <tr key={c.change}>
                  <td>{c.change}</td>
                  <td>{c.path}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          A large redesign or a new feature shipped over the air can still be a problem even when it is only JavaScript. When in doubt,
          ship it in a store release so it goes through review.
        </p>
      </DocSection>

      <DocSection id="what-patchpilot-enforces" title="What PatchPilot enforces">
        <p>PatchPilot handles the technical side. It can&apos;t judge whether a change fits your app&apos;s purpose; that is up to you.</p>
        <ul>
          <li>
            Every update is built for one <Link href="/docs/concepts#runtimes">runtime</Link>, a fingerprint of the native build. Any
            change to native code, native dependencies, React Native or Hermes gives a new runtime, and devices only accept updates for
            their own. An update can&apos;t reach a build whose native code it wasn&apos;t made for.
          </li>
          <li>
            The bundle must be Hermes bytecode, and assets must be common image, font or text formats. Plain JavaScript bundles, archives
            and native binaries such as dex, .so, APK and IPA files are refused on upload.
          </li>
          <li>The SDK never replaces native code. It only chooses which verified bundle React Native starts.</li>
          <li>
            Updates and rollout steps are signed with your keys and verified on the device against the root in the store build. See{" "}
            <Link href="/docs/signing">Signing and keys</Link>.
          </li>
        </ul>
        <p>None of this means a store will accept a given update. App review and policy enforcement stay with Apple and Google.</p>
      </DocSection>
    </DocPage>
  );
}
