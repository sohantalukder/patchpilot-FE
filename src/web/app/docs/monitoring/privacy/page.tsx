import Link from "next/link";

import { CodeBlock } from "../../code-block";
import { DocPage } from "../../doc-page";
import { DocSection } from "../../doc-section";
import { Note } from "../../note";
import { docMetadata } from "../../doc-metadata";

export const metadata = docMetadata(
  "/docs/monitoring/privacy",
  "PatchPilot monitoring privacy: consent, capture switches, masking, built-in redaction, scrubbing rules, hashed user IDs, permissions, IP and country, retention periods and deleting an installation's data.",
);

const rules = `text: order-*
text: ??-????-????
key: customer_note`;

const retention = [
  { what: "Logs, spans, metrics and profiles", kept: "The plan's history: 7 days on Free, 30 on Starter, 90 on Pro and Business" },
  { what: "Individual sessions", kept: "8 days" },
  { what: "Hourly issue counts and release health numbers", kept: "90 days" },
  { what: "Screenshots, frames, files attached to errors, replays", kept: "14 days" },
  { what: "User feedback", kept: "90 days" },
  { what: "Monitor history", kept: "90 days" },
  { what: "Records waiting on the device for consent", kept: "7 days" },
];

export default function MonitoringPrivacyPage() {
  return (
    <DocPage href="/docs/monitoring/privacy">
      <Note title="Your privacy policy">
        You decide what your app collects and you are responsible for telling your users. Make sure your privacy policy and consent screen
        cover monitoring before you ship it. PatchPilot makes no claim of compliance with any law for you.
      </Note>

      <DocSection id="consent" title="Consent and off switches">
        <ul>
          <li>Nothing is sent until the user&apos;s consent is granted. Refusing deletes the queue on the device.</li>
          <li>Monitoring is off for an app until someone turns it on, and owners and admins can pause it.</li>
          <li>Screenshots, frames, replay, taps, tracing, profiles and accessibility settings are each off until you turn them on.</li>
          <li>Debug builds send nothing unless you ask them to.</li>
        </ul>
      </DocSection>

      <DocSection id="not-sent" title="What is never sent or stored">
        <ul>
          <li>HTTP query strings, fragments, headers and bodies.</li>
          <li>Text typed into fields, and the text of views in a view outline.</li>
          <li>The client&apos;s IP address. If the app&apos;s Country setting is on (the default), the server keeps the country and drops the address.</li>
          <li>Registers, memory, open files and the system log from Android crash reports.</li>
          <li>Author emails, from the commits your CI uploads.</li>
        </ul>
      </DocSection>

      <DocSection id="redaction" title="Built-in redaction">
        <p>
          On the device and again on the server, log bodies, attributes, tags, exception messages, steps and tap labels are checked for secrets:
        </p>
        <ul>
          <li>
            A value is replaced when its key contains a word like token, secret, password, pin, cvv, cookie, auth, credential or apikey.
          </li>
          <li>JWTs, PEM blocks and PatchPilot tokens become <code>[redacted]</code>; bearer and basic credentials keep only their first word.</li>
          <li>Email addresses become <code>[email]</code> and valid card numbers <code>[card]</code>.</li>
        </ul>
        <p>Redaction catches known shapes only. A name or an address your app logs in plain text is stored as it is.</p>
      </DocSection>

      <DocSection id="scrubbing" title="Scrubbing rules">
        <p>
          Owners and admins can add up to 50 rules per app in Stability settings. <code>text:</code> replaces matching text with{" "}
          <code>[filtered]</code>: <code>*</code> matches any run of characters (at the end of a pattern, the rest of the word) and{" "}
          <code>?</code> one character. <code>key:</code> drops tags, attributes and extra data with that name.
        </p>
        <CodeBlock code={rules} label="scrubbing rules" />
        <p>Rules run after built-in redaction and apply to records that arrive after you save them. They don&apos;t apply to files attached to errors.</p>
      </DocSection>

      <DocSection id="masking" title="Masking">
        <p>
          Screenshots, frames and replays mask text, inputs and images, and always mask secure fields, web views, video, camera views and Android
          windows marked secure. Masking is best effort; see{" "}
          <Link href="/docs/monitoring/replay">Screenshots, replay and feedback</Link>.
        </p>
      </DocSection>

      <DocSection id="ids" title="User and installation IDs">
        <p>
          <code>setUser</code> sends your user ID, and the server stores only a keyed hash of it, different for each organization. Each
          installation has a random ID; the console shows a short keyed hash of it.
        </p>
      </DocSection>

      <DocSection id="access" title="Who can see what">
        <ul>
          <li>Every role that can see the app reads its monitoring data, except Billing.</li>
          <li>
            Owners, admins and developers can also read the sensitive parts: source lines, user ID hashes, screenshots, frames, replays, view
            outlines, attached files, and feedback names and emails. Each of those reads is audited.
          </li>
          <li>Owners, admins, developers and release managers triage issues.</li>
          <li>AI agents connected over MCP can&apos;t read monitoring data, and PatchPilot staff have no access to it.</li>
        </ul>
      </DocSection>

      <DocSection id="retention" title="Retention">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Data</th>
                <th scope="col">Kept</th>
              </tr>
            </thead>
            <tbody>
              {retention.map((r) => (
                <tr key={r.what}>
                  <td>{r.what}</td>
                  <td>{r.kept}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>Monitoring data isn&apos;t in the organization export or the backups.</p>
      </DocSection>

      <DocSection id="deletion" title="Deleting a user's data">
        <p>
          Call <code>deleteData()</code> in the app when a user asks, or delete an installation&apos;s data from the console (owners and admins).
          PatchPilot deletes that installation&apos;s logs, sessions, events, spans, metrics, profiles, feedback, replays and attachments; issue
          counts stay. The device then starts with a new installation ID.
        </p>
      </DocSection>
    </DocPage>
  );
}
