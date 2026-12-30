import Link from "next/link";

import { DeviceLifecycle } from "../../visuals/device-lifecycle";
import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata(
  "/docs/troubleshooting",
  "Why a PatchPilot update was not offered, failed to verify or download, or fell back to the store build, and where to look in the device, the CLI and the console.",
);

const notOffered = [
  {
    cause: "Runtime mismatch",
    check: "An update is built for one runtime, and a device only gets updates for its own. A store build made after a native change has a new runtime. Run patchpilot embed before every store build, and build the update from the same native setup.",
  },
  {
    cause: "Wrong channel",
    check: "A store build follows the channel it was embedded with. Compare the channel in getStatus() with the deployment's channel.",
  },
  {
    cause: "Step or root expired",
    check: "A signed step is valid for 90 days and a root until its expiry date. After either, the server serves no update. Sign a new step, or push a newer root.",
  },
  {
    cause: "Generation not higher",
    check: "A device only accepts a step with a generation above the one it holds. Compare generation in getStatus() with the deployment's latest step.",
  },
  {
    cause: "Withdrawn",
    check: "checkForUpdate() returns withdrawn, and every installation of the target goes back to its store bundle. Deploy the update again to offer it.",
  },
  {
    cause: "Paused",
    check: "A paused deployment is not offered to installations that don't have it yet. A guardrail can pause it too. Resume it on the deployment page.",
  },
  {
    cause: "Held by PatchPilot",
    check: "PatchPilot security or operations staff can hold a deployment during an incident. It then acts as paused, and you can't resume it, though you can still withdraw it. When the hold is released the deployment stays paused until you resume it.",
  },
  {
    cause: "Outside the rollout",
    check: "Each installation has a fixed place in a deployment's rollout. At 10%, nine installations in ten get no_update. Raise the percentage with a new signed step.",
  },
  {
    cause: "Quarantined on this device",
    check: "An update that already failed on a device is never downloaded there again. checkForUpdate() returns quarantined.",
  },
];

const verifyErrors = [
  { code: "signature", means: "A signature by one of the root's keys did not verify. This means the document was changed after signing." },
  { code: "threshold", means: "Too few of the root's keys signed for that role." },
  { code: "expired", means: "The root or the rollout step is outside its validity period." },
  { code: "scope", means: "The root's deployment role does not name the step's channel." },
  { code: "target", means: "The step is for another app, platform, runtime or channel." },
  { code: "generation", means: "The step's generation is not above the one the device holds." },
  { code: "digest", means: "The content does not match the digest in the signed step, or a downloaded file does not match the manifest." },
  { code: "version", means: "A newer root is not exactly one version above the root the device trusts." },
  { code: "app", means: "The document names another app than the root." },
];

const downloadProblems = [
  { code: "download.network", label: "No network", fix: "The device was offline or the connection dropped. It tries again on its next update check." },
  { code: "download.storage", label: "Storage full", fix: "The device had no room for the update. It tries again once space is freed." },
  {
    code: "download.digest",
    label: "File didn't match its signature",
    fix: "A downloaded file differed from the signed manifest, so it was thrown away. A proxy or broken network can cause this. If many devices report it, contact support.",
  },
  { code: "download.parse", label: "Damaged file", fix: "The manifest or a file couldn't be read. If many devices report it, contact support." },
  { code: "download.url", label: "Download link expired", fix: "The link timed out before the download finished. The next update check gets a fresh one." },
];

const limits = [
  { what: "Update checks (/v1/check, /v1/data/check, /v1/store/check)", per: "Client address", limit: "600 a minute" },
  { what: "Update checks", per: "Installation", limit: "30 a minute" },
  { what: "Event batches (/v1/events)", per: "Client address", limit: "600 a minute" },
  { what: "Event batches", per: "Installation", limit: "10 a minute" },
];

export default function TroubleshootingPage() {
  return (
    <DocPage href="/docs/troubleshooting">
      <DocSection id="not-offered" title="An update is not offered">
        <p>
          When <code>checkForUpdate()</code> returns <code>no_update</code>, the server found nothing this installation should run. These
          are the reasons, in the order the server checks them. The last one is decided on the device.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Cause</th>
                <th scope="col">What to check</th>
              </tr>
            </thead>
            <tbody>
              {notOffered.map((r) => (
                <tr key={r.cause}>
                  <td className="whitespace-nowrap">{r.cause}</td>
                  <td>{r.check}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Also check that the update was rolled out at all: a deployment on production waits as <code>awaiting_approval</code> until another
          member approves it, and nothing is offered before its first signed step is published. See{" "}
          <Link href="/docs/rollouts">Rollouts and health</Link>.
        </p>
      </DocSection>

      <DocSection id="signature-errors" title="Signature or root errors">
        <p>
          When the device refuses what the server sent, <code>checkForUpdate()</code> returns <code>error</code> with a short code in its{" "}
          <code>error</code> field, and nothing changes on the device. The codes for signed documents are:
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">error</th>
                <th scope="col">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {verifyErrors.map((e) => (
                <tr key={e.code}>
                  <td>
                    <code>{e.code}</code>
                  </td>
                  <td>{e.means}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          The trust root in a store build only changes with a new store build, so a device checks everything against that root and the
          newer versions chained from it. Rotate keys as described in <Link href="/docs/signing#rotation">Rotating keys</Link>, and ship a
          store release if you lost the root keys.
        </p>
        <p>
          On the server side, a step is published only if its signature verifies against your current root, the root names the channel,
          and the bytes are exactly the prepared ones. After a root expires, the server refuses new signatures until you push a newer root.
          Every root upload and signature, accepted or refused, is in the organization&apos;s audit log.
        </p>
      </DocSection>

      <DocSection id="fell-back" title="The device went back to an earlier bundle">
        <ul>
          <li>
            The app did not call <code>markHealthy()</code>, or crashed within 5 seconds of calling it. An update that starts twice without
            being confirmed healthy is quarantined, and the app goes back to its last good bundle. An app that never calls{" "}
            <code>markHealthy()</code> sets aside every update.
          </li>
          <li>Before every start the SDK checks each file&apos;s size and SHA-256. A mismatch quarantines the update.</li>
          <li>The deployment was withdrawn.</li>
          <li>The user installed a new store build or the native runtime changed, which drops every downloaded update.</li>
        </ul>
        <p>
          A quarantined update is never downloaded again on that device. <code>getStatus()</code> lists quarantined update IDs and the last
          error. In the console, rollbacks show in the update&apos;s Problems section as Crashed before confirming or Files changed on the
          device. See <Link href="/docs/react-native-sdk#health-window">The health window</Link> and{" "}
          <Link href="/docs/react-native-sdk#fallback">Fallback and quarantine</Link>.
        </p>
        <DeviceLifecycle />
      </DocSection>

      <DocSection id="downloads-fail" title="Downloads fail">
        <p>
          A failed download changes nothing on the device. The Problems section on the update&apos;s page groups failed downloads by
          reason:
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Reason</th>
                <th scope="col">Shown as</th>
                <th scope="col">What it means</th>
              </tr>
            </thead>
            <tbody>
              {downloadProblems.map((p) => (
                <tr key={p.code}>
                  <td>
                    <code>{p.code}</code>
                  </td>
                  <td>{p.label}</td>
                  <td>{p.fix}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Download links last 15 minutes. On the device, the same failures come back from <code>checkForUpdate()</code> as{" "}
          <code>error</code> with <code>network</code>, <code>storage</code>, <code>digest</code> or <code>parse</code>.
        </p>
      </DocSection>

      <DocSection id="rate-limits" title="429 and 503 from the delivery API">
        <p>
          The delivery API limits requests per client address before it reads the body, and per installation after:
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Requests</th>
                <th scope="col">Counted per</th>
                <th scope="col">Limit</th>
              </tr>
            </thead>
            <tbody>
              {limits.map((l) => (
                <tr key={`${l.what}-${l.per}`}>
                  <td>{l.what}</td>
                  <td>{l.per}</td>
                  <td className="whitespace-nowrap">{l.limit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Over a limit the API answers 429 with a <code>Retry-After</code> header. A 503 is <code>temporarily_unavailable</code>: keep running
          the current bundle and retry later. The API also answers 503 when it cannot reach its rate limiter, rather than let requests
          through unchecked. The React Native SDK treats both as <code>temporarily_unavailable</code> and keeps what it runs.
        </p>
        <p>
          The installation limit is usually hit by calling <code>checkForUpdate()</code> in a loop or on every screen. Check at launch or
          when your app returns to the foreground. The address limit can be hit by many test devices behind one office network address.
        </p>
      </DocSection>

      <DocSection id="doctor" title="Check the project with patchpilot doctor">
        <p>Run it from the root of the linked project:</p>
        <CodeBlock code="patchpilot doctor" />
        <p>
          It checks the saved credentials, that the API accepts the token and that the token has the <code>apps:read</code> and{" "}
          <code>releases:write</code> scopes, the project link in <code>patchpilot.json</code> and each platform&apos;s runtime fingerprint.
          It prints one line per check and exits non-zero if any fail. Every CLI command exits with <code>1</code> when it ran and failed,
          with the reason on standard error, and <code>2</code> when the command line was wrong. See{" "}
          <Link href="/docs/cli">CLI</Link>.
        </p>
      </DocSection>

      <DocSection id="store-sync" title="Store sync errors">
        <p>
          With a saved store key, each connection on the app&apos;s Store page shows Not connected, Checking, Connected or Failing. A
          failing connection shows the store&apos;s last error under it. Replace the key if it was revoked or lacks access, then choose Sync
          now. Syncs also run every 30 minutes.
        </p>
        <ul>
          <li>
            To read Play&apos;s tracks, a sync opens an edit and deletes it. Play allows one open edit per account, so a sync can end
            another tool&apos;s open edit and make its next call fail. The CLI retries an ended edit once.
          </li>
          <li>
            A change made in Play Console or App Store Connect shows up after the next sync with a saved key, and never in CLI-only mode.
          </li>
          <li>If saving keys is off on the server, the Store page says so. The CLI works without a saved key.</li>
        </ul>
        <p>
          See <Link href="/docs/store-releases">Store releases</Link>.
        </p>
      </DocSection>

      <DocSection id="where-to-look" title="Where to look">
        <ul>
          <li>
            On the device, <code>getStatus()</code> returns what the SDK runs, its channel and runtime, the generation it holds, quarantined
            updates and the last error. Show it on a diagnostics screen or attach it to a support ticket.
          </li>
          <li>
            On each update&apos;s page in the console, the Problems section lists installations that keep failing to download it, went back
            from it, or are stuck before running or confirming it, from device reports of the last 90 days at most.
          </li>
          <li>
            Export CSV in the Problems section gives the affected installations with full IDs, platform, OS and SDK version, build, channel,
            problem, failed downloads and when each was first and last seen.
          </li>
          <li>
            Select an installation ID there to see its timeline: every event in your plan&apos;s window, newest first, with its build and
            channel.
          </li>
          <li>
            Activity, in the organization&apos;s sidebar, is the audit log: everything members, API tokens and PatchPilot did, including
            refused attempts. Owners and admins see it.
          </li>
        </ul>
        <p>
          Problems, timelines and health numbers come from telemetry, so they only cover builds embedded with <code>--telemetry</code> and
          installations that have not turned events off. If you are still stuck, open a ticket as described in{" "}
          <Link href="/docs/support">Support</Link>.
        </p>
      </DocSection>
    </DocPage>
  );
}
