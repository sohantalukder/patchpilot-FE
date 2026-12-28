import Link from "next/link";

import { EntityMap } from "../../visuals/entity-map";
import { AtAGlance } from "../at-a-glance";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata("/docs/concepts", "Organizations, roles, apps, runtimes, releases, updates, channels, deployments, approvals and rollback in PatchPilot.");

const roles = [
  { role: "owner", can: "Everything, including managing billing and giving or taking away the owner role." },
  { role: "admin", can: "Everything except managing billing and assigning owners." },
  { role: "release_manager", can: "Read access, plus creating deployments, preparing rollout steps, pausing and resuming." },
  { role: "approver", can: "Read access, plus approving or rejecting deployments on protected channels. Does not take a seat." },
  { role: "billing", can: "Read access, plus seeing and managing the plan, usage and invoices." },
  { role: "developer", can: "Read access to the organization, its members and its apps." },
  { role: "qa", can: "Read access to the organization, its members and its apps." },
  { role: "viewer", can: "Read access to the organization, its members and its apps." },
];

export default function ConceptsPage() {
  return (
    <DocPage href="/docs/concepts">
      <AtAGlance
        items={[
          "An organization owns apps, members, API tokens, the audit log and the subscription.",
          "An update is built for exactly one runtime. A mismatch means no update, never the closest match.",
          "A deployment puts one signed update on one target, up to a maximum rollout you choose.",
          "production starts protected: every deployment to it needs a second member's approval.",
          "A rollback is a new deployment of an older signed update.",
        ]}
      />
      <EntityMap />
      <DocSection id="organizations" title="Organizations">
        <p>
          An organization owns apps, members, API tokens, the audit log and the subscription. Everything you do in PatchPilot happens
          inside one organization, and no record can point into another. Members join by invitation; an invitation is bound to the
          invitee&apos;s verified email, can be used once and expires after 7 days.
        </p>
        <p>
          API tokens act for one organization, only within the scopes they were given. They are how the CLI and CI talk to PatchPilot.
          Tokens cannot approve deployments or touch billing.
        </p>
      </DocSection>

      <DocSection id="roles" title="Roles">
        <p>Each member has one role per organization. The API enforces them; a hidden button in the console is only a convenience.</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Role</th>
                <th scope="col">Can</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => (
                <tr key={r.role}>
                  <td>
                    <code>{r.role}</code>
                  </td>
                  <td>{r.can}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          In the current build, developer, QA and viewer have the same read-only access. Owners and admins manage members, invitations and
          API tokens. The last owner of an organization cannot be removed.
        </p>
      </DocSection>

      <DocSection id="apps" title="Apps and platforms">
        <p>
          An app is one product, with a name and a slug that is unique in the organization. The CLI finds the app by its slug. An app runs
          on one or both platforms: <code>android</code>, identified by its package name, and <code>ios</code>, identified by its bundle
          ID. The only framework is bare React Native.
        </p>
      </DocSection>

      <DocSection id="runtimes" title="Runtimes">
        <p>
          A runtime is a registered native build environment, identified by a compatibility fingerprint. An update is built for exactly
          one runtime, and a device only accepts updates for its own. A mismatch means no update, never the closest match.
        </p>
        <p>The CLI computes the fingerprint from the project at build time, and the server recomputes it rather than trusting a hash. It covers:</p>
        <ul>
          <li>the platform, the React Native version and the Hermes compiler version;</li>
          <li>every dependency that ships native code, by name and version;</li>
          <li>the native lock and build files (Gradle files and lockfiles on Android, <code>Podfile.lock</code> on iOS);</li>
          <li>the native source (<code>android/app/src</code> on Android, <code>ios/</code> on iOS);</li>
          <li>the build variant, and on Android the ABIs.</li>
        </ul>
        <p>
          Any change to these gives a new runtime, so older updates are never offered to the new build. A JavaScript-only change keeps the
          runtime. The fingerprint is a safeguard, not proof that a change is safe: native code outside those folders, such as a local
          native module in the JavaScript tree, is covered only through its package version.
        </p>
      </DocSection>

      <DocSection id="releases" title="Store releases">
        <p>
          A release is one store build: platform, store version, build number and the runtime it was built with. Releases and runtimes are
          permanent records. A mistaken build gets a new release, not an edit. One runtime can serve many store builds, so updates bind to
          the runtime, not to a single release.
        </p>
      </DocSection>

      <DocSection id="updates" title="Updates">
        <p>
          An update is a Hermes bytecode bundle plus its assets, for one app, platform and runtime. The CLI uploads each file; the server
          checks its type, size and SHA-256 and stores it unchanged. The server then drafts a manifest listing every file, and you sign
          that manifest with your content key. A signed update never changes.
        </p>
        <p>
          Uploads accept only Hermes bytecode for the bundle and common image, font and text formats for assets. Archives, native
          binaries and plain JavaScript bundles are refused.
        </p>
      </DocSection>

      <DocSection id="channels" title="Channels">
        <p>
          A channel is where a build looks for updates. Every app has <code>production</code> and <code>staging</code>. The store build
          names its channel when you run <code>patchpilot embed --channel</code>, and your trust root lists which channels your deployment
          key may sign for.
        </p>
        <p>
          <code>production</code> cannot be deleted or renamed, and it starts protected: every deployment to it needs a second
          member&apos;s approval until an owner turns approval off for it.
        </p>
      </DocSection>

      <DocSection id="deployments" title="Deployments">
        <p>
          A deployment puts one signed update on one target (app, platform, runtime and channel), up to a maximum rollout you choose when
          you create it. A target has one active deployment at a time; when a new deployment publishes its first step, it supersedes the
          old one.
        </p>
        <p>
          States: <code>awaiting_approval</code>, then <code>approved</code> or <code>rejected</code>, then <code>active</code> (and{" "}
          <code>paused</code> and back), and finally <code>superseded</code> or <code>withdrawn</code>. On an unprotected channel a
          deployment starts as <code>approved</code>.
        </p>
      </DocSection>

      <DocSection id="rollout-percentages" title="Rollout percentages">
        <p>
          A rollout step names a percentage from 0.01 to 100, with at most two decimals. Each installation falls into a fixed bucket
          computed from the app, the channel, the deployment&apos;s rollout seed and the installation&apos;s random ID. With the seed fixed
          for the life of a deployment, raising the percentage only adds installations. The server and the device use the same function,
          so a device can check that it really was in the rollout.
        </p>
      </DocSection>

      <DocSection id="approvals" title="Approvals">
        <p>
          On a protected channel, a deployment waits for an approval. The approver must be an owner, admin or approver, must not be the
          person who requested it (for a CLI request, the person who created the token), and must have signed in within the last 10
          minutes. The approval covers the exact update, target and maximum rollout, and stays usable for 7 days.
        </p>
      </DocSection>

      <DocSection id="pause-resume-withdraw" title="Pause, resume and withdraw">
        <ul>
          <li>
            <strong>Pause</strong> stops offering the update to installations that do not have it yet. Nothing on devices is undone, and
            nothing is signed.
          </li>
          <li>
            <strong>Resume</strong> starts offering it again, after checking that the latest signed step and the trust root have not
            expired.
          </li>
          <li>
            <strong>Withdraw</strong> is a signed step that reaches every installation, in or out of the rollout, and sends it back to the
            bundle in its store build.
          </li>
        </ul>
      </DocSection>

      <DocSection id="rollback" title="Rollback">
        <p>
          A rollback is a new deployment of an older signed update on the same target. It goes through approval like any other
          deployment. It is refused when the older update cannot read data written by the current one. For devices, a rollback is simply a
          newer step, so nothing old is replayed. Details are in <Link href="/docs/rollouts#rollback">Rollouts and health</Link>.
        </p>
      </DocSection>
    </DocPage>
  );
}
