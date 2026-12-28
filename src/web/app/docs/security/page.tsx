import Link from "next/link";

import { securityContact, securityFormPath } from "../../security-contact";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata("/docs/security", "How to report a security problem in PatchPilot, what is in scope, and what happens after you report.");

/** The reporting address is set per deployment, so it is read at request time. */
export const dynamic = "force-dynamic";

const goals = [
  { step: "Confirm we received the report", goal: "3 working days" },
  { step: "First assessment and severity", goal: "10 working days" },
  { step: "Fix or mitigate a critical problem", goal: "2 days" },
  { step: "Fix or mitigate a high problem", goal: "7 days" },
  { step: "Fix or mitigate a medium problem", goal: "30 days" },
  { step: "Fix a low problem", goal: "Next planned release" },
];

export default function SecurityPage() {
  const reporting = securityContact();
  const address = reporting?.contact.replace(/^mailto:/, "");
  return (
    <DocPage href="/docs/security">
      <DocSection id="report" title="How to report">
        {reporting?.email ? (
          <p>
            Send the report to <a href={reporting.contact}>{address}</a>. The same address is in our{" "}
            <a href="/.well-known/security.txt">security.txt</a>. You can also use the{" "}
            <Link href={securityFormPath}>support form</Link> with the Security topic.
          </p>
        ) : (
          <p>
            Use the <Link href={securityFormPath}>support form</Link> and choose Security. You don&apos;t need an account; we confirm your
            email address and reply by email. If you have an account, you can also open a support ticket in the console. The same
            channel is in our <a href="/.well-known/security.txt">security.txt</a>.
          </p>
        )}
        <p>Include:</p>
        <ul>
          <li>what the problem is and where: host, endpoint, SDK and version;</li>
          <li>steps to reproduce it, or a proof of concept;</li>
          <li>what an attacker could do with it;</li>
          <li>whether you have told anyone else.</li>
        </ul>
        <p>
          Don&apos;t put customer data, keys or tokens in the report. If you came across any, say so and delete your copy. We don&apos;t
          publish an encryption key for reports; for a sensitive report, send a first message without the details and we will agree on a way to
          share them.
        </p>
      </DocSection>

      <DocSection id="scope" title="In scope">
        <ul>
          <li>The public site, the customer console and the customer API used by the console and the CLI.</li>
          <li>The update and telemetry API that apps call.</li>
          <li>The React Native, React Native data, Kotlin and KMP, Swift and Flutter SDKs, and the patchpilot CLI.</li>
        </ul>
        <p>
          We most want to hear about: a device accepting an update or data revision its owner did not sign, one organization reading or
          changing another&apos;s data, approving your own deployment or store action, getting around sign-in, sessions or two-factor, reaching
          the staff service from the internet, and server-side request forgery through webhooks or store calls. The design these rely on is in{" "}
          <Link href="/docs/signing">Signing and keys</Link>.
        </p>
      </DocSection>

      <DocSection id="out-of-scope" title="Out of scope">
        <ul>
          <li>The staff console and any host not listed above.</li>
          <li>Volumetric denial of service, load testing and spam.</li>
          <li>Social engineering, phishing and physical attacks.</li>
          <li>
            Services we use but don&apos;t run, such as the sign-in provider, Paddle, Google Play, App Store Connect and our storage and hosting
            providers. Report their own flaws to them, and tell us if PatchPilot uses them in an unsafe way.
          </li>
          <li>Scanner output with no shown impact, missing headers with no exploit, self-XSS, and email SPF, DKIM or DMARC settings alone.</li>
          <li>Problems that need a rooted or jailbroken device or a compromised developer machine, unless they break update signing.</li>
          <li>Vulnerabilities in a customer&apos;s own app.</li>
        </ul>
      </DocSection>

      <DocSection id="rules" title="Rules">
        <ul>
          <li>Use only accounts and organizations you created. Don&apos;t access, change or delete data that isn&apos;t yours.</li>
          <li>Stop once you have shown the problem. Don&apos;t keep access or move into other systems.</li>
          <li>Don&apos;t run tests that could slow the service down for others.</li>
          <li>Give us a reasonable time to fix the problem before you publish anything.</li>
        </ul>
      </DocSection>

      <DocSection id="response" title="What we aim to do">
        <p>These are goals, not a service level agreement. Fix times count from when we confirm the problem.</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Step</th>
                <th scope="col">Goal</th>
              </tr>
            </thead>
            <tbody>
              {goals.map((g) => (
                <tr key={g.step}>
                  <td>{g.step}</td>
                  <td>{g.goal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>We will tell you when the problem is fixed and, if you agree, credit you by name.</p>
      </DocSection>

      <DocSection id="rewards" title="Rewards">
        <p>There is no bug bounty and no paid reward.</p>
      </DocSection>

      <DocSection id="safe-harbour" title="Safe harbour">
        <p>
          If you act in good faith and follow this policy, we will not take legal action against you for your research, and we will not ask
          anyone else to. If someone else brings a claim over research that followed this policy, we will say that it was authorised. This
          covers only PatchPilot&apos;s own systems; we can&apos;t authorise testing of the services listed as out of scope.
        </p>
      </DocSection>
    </DocPage>
  );
}
