import Link from "next/link";

import { DeploymentStates } from "../../visuals/deployment-states";
import { RolloutSimulator } from "../../visuals/rollout-simulator";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { Note } from "../note";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata("/docs/rollouts", "How PatchPilot rollouts work: channels, approvals, signed steps, guardrails and the release health numbers.");

const numbers = [
  { name: "Active installations", def: "Installations that started the app on a day. Each counts once that day, under the update its last session ran." },
  { name: "Installations per update", def: "The same daily count, split by the update each installation ran, or the store bundle." },
  { name: "Downloaded", def: "Installations that downloaded and verified the update." },
  { name: "Started", def: "Installations that started the update for the first time." },
  { name: "Healthy", def: "Installations where the update called markHealthy() and survived the 5-second window." },
  { name: "Rolled back", def: "Installations where the SDK set the update aside because it was not confirmed healthy or its files changed." },
  { name: "Rollback rate", def: "Rolled back divided by started." },
];

export default function RolloutsPage() {
  return (
    <DocPage href="/docs/rollouts">
      <DocSection id="channels" title="Channels">
        <p>
          Every app has <code>production</code> and <code>staging</code>. A store build follows the channel it was embedded with, and your
          trust root decides which channels your deployment key may sign for. Production starts protected: every deployment to it needs a
          second member&apos;s approval. Staging does not. An owner can turn approval on or off for any channel on the app&apos;s overview;
          the change needs a sign-in from the last 10 minutes and is recorded in the audit log. A solo team can ship to production that
          way, and every step is still signed with your deployment key.
        </p>
        <p>
          A common path is to test an update on staging builds first, then deploy the same signed update to production. Nothing is rebuilt,
          so production gets exactly the bytes you tested.
        </p>
      </DocSection>

      <DocSection id="approvals" title="Approvals">
        <p>
          <code>patchpilot deploy create</code> on production fixes an approval request: the update and its content digest, the target, the
          maximum rollout, the rollout seed and who asked. The deployment then waits as <code>awaiting_approval</code>.
        </p>
        <ul>
          <li>An owner, admin or approver approves or rejects it on the deployment page in the console.</li>
          <li>The approver must be someone other than the requester. For a CLI request, the requester is the person who created the token.</li>
          <li>The approver must have signed in within the last 10 minutes. The console offers a fresh sign-in when needed.</li>
          <li>The approval covers exactly that request and stays usable for 7 days. API tokens cannot approve.</li>
        </ul>
      </DocSection>

      <DocSection id="steps" title="Signed steps">
        <p>
          A step is the next signed instruction for a deployment: activate at some percentage, up to the approved maximum, or withdraw. The
          server prepares the exact document and keeps one prepared step per target. You sign it with your deployment key, using{" "}
          <code>patchpilot deploy step --key</code> or <code>patchpilot deploy sign</code>. The server publishes it only if the signature
          verifies against your current root, the root names the channel, and the bytes are exactly the prepared ones.
        </p>
        <ul>
          <li>
            Every step carries a generation, one higher than the last on that target. Devices accept only generations above the one they
            hold, so an old step can never be replayed.
          </li>
          <li>Published steps never change. A step is valid for 90 days; re-signing the same rollout before then is just another step and needs no new approval.</li>
          <li>
            Each installation&apos;s place in the rollout is fixed for the life of a deployment, so raising the percentage only adds
            installations.
          </li>
        </ul>
        <p>Preparing a step also works from the console&apos;s deployment page. Signing it always happens in the CLI, where your key is.</p>
        <RolloutSimulator />
      </DocSection>

      <DocSection id="pause-withdraw" title="Pause, resume and withdraw">
        <p>
          Pause stops offering the update to installations that do not have it yet; installations that run it keep it. Resume checks that
          the latest step and the root have not expired, then offers it again. Neither is signed.
        </p>
        <p>
          Withdraw is a signed step. It reaches every installation of the target, in the rollout or not, and sends it back to its store
          bundle. A withdrawal needs no approval, even on production.
        </p>
        <DeploymentStates />
      </DocSection>

      <DocSection id="rollback" title="Rollback">
        <p>
          To go back to an earlier update, deploy that older signed update again on the same target. It is a new deployment with higher
          generations, so on production it needs an approval like any other. It is refused if the older update cannot read data written by
          the current one. When you only need to stop an update fast, withdraw instead.
        </p>
        <p>Offline devices cannot be forced to update or roll back; they act on the next check they make.</p>
      </DocSection>

      <DocSection id="guardrails" title="Guardrails">
        <p>
          A guardrail pauses a deployment when too many installations roll the update back. You set it on the deployment page in the
          console (owner, admin or release manager), and the change is recorded in the audit log. It has two numbers:
        </p>
        <ul>
          <li>a maximum rollback rate;</li>
          <li>a minimum sample: started installations, from 100 to 1,000,000, with a default of 500.</li>
        </ul>
        <p>
          About once a minute, after new events are counted, PatchPilot checks each guarded active deployment. Once the update has been
          started by at least the minimum number of installations since the deployment&apos;s first published step, and rolled back
          divided by started is above the maximum, it pauses the deployment and writes an audit event.
        </p>
        <p>
          A guardrail only ever pauses. It never rolls back or signs anything; rollback stays a decision a person makes and signs. Since
          events come from devices and can be faked by anyone with an app&apos;s IDs, the worst a forged report can do is pause a rollout,
          which a member can resume.
        </p>
        <Note title="Getting told about a pause">
          A guardrail pause can reach you as a signed <Link href="/docs/webhooks">webhook</Link> or as an email (choose which in the
          console under Settings, Notifications). There is no Slack integration; point a webhook at your own relay. The deployment page
          and the audit log always show it.
        </Note>
      </DocSection>

      <DocSection id="health" title="Release health numbers">
        <p>
          The console shows usage on the app overview and health on each signed update. All of it comes from telemetry, so it only covers
          builds embedded with <code>--telemetry</code> and installations that have not turned events off. See{" "}
          <Link href="/docs/react-native-sdk#telemetry">Telemetry</Link>.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Number</th>
                <th scope="col">Definition</th>
              </tr>
            </thead>
            <tbody>
              {numbers.map((n) => (
                <tr key={n.name}>
                  <td className="whitespace-nowrap">{n.name}</td>
                  <td>{n.def}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3>How to read them</h3>
        <ul>
          <li>Counts are installations, not people. The installation ID is random and changes when the app is reinstalled.</li>
          <li>Daily counts are not added up into a monthly active figure.</li>
          <li>
            Update totals add days together. Each stage is reported once per update, except failed downloads, which can repeat and are
            labelled as reports.
          </li>
          <li>Rates appear only once 500 installations have started the update. Below that the console says there is not enough data.</li>
          <li>
            Each chart shows when it was last computed. Numbers lag by up to a minute plus the device&apos;s own delay, since events are sent
            after an update check.
          </li>
          <li>How many days you can look back depends on your plan.</li>
        </ul>
      </DocSection>
    </DocPage>
  );
}
