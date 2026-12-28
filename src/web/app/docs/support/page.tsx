import Link from "next/link";

import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata("/docs/support", "How to get help with PatchPilot: support tickets in the console, the contact form if you have no account, and what to include in a report.");

export default function SupportPage() {
  return (
    <DocPage href="/docs/support">
      <DocSection id="status" title="Where to get help">
        <p>
          If you have an account, open a support ticket from the console. If you don&apos;t, use the{" "}
          <Link href="/support#contact-form">contact form</Link>. These docs cover everything else.
        </p>
      </DocSection>

      <DocSection id="no-account" title="Without an account">
        <p>
          The <Link href="/support#contact-form">contact form</Link> takes questions about sales, support and security from anyone. We email you a link
          to confirm your address, and your message reaches the team only after you click it. Replies come by email. For a security
          problem, see <Link href="/docs/security">Report a vulnerability</Link>.
        </p>
      </DocSection>

      <DocSection id="tickets" title="Support tickets">
        <p>
          In the console, choose <strong>Support</strong> in the sidebar, then <strong>New ticket</strong>. Describe the problem and attach
          screenshots, logs or exports: PNG, JPEG, WebP, PDF, text and <code>.log</code> files, JSON or ZIP, up to 10 MiB each and five
          per message. We check every file before anyone can download it, and download links last five minutes.
        </p>
        <p>
          Every member can open tickets and sees their own; owners and admins see all of the organization&apos;s tickets. PatchPilot
          support sees only what you put in a ticket. If they need to look at your apps or deployments, they ask for access from the
          ticket, and an owner allows it for a few hours or declines, right in the thread.
        </p>
        <p>
          Email notifications are not switched on yet, so check the Support page for replies. The sidebar shows how many replies you
          haven&apos;t read.
        </p>
      </DocSection>

      <DocSection id="discord" title="Discord">
        <p>
          There is no PatchPilot Discord server. If one opens, we&apos;ll post the invite here.
        </p>
      </DocSection>

      <DocSection id="report" title="What to include in a report">
        <p>Whichever channel you use, these details make a problem much faster to track down:</p>
        <ul>
          <li>
            The output of <code>patchpilot version</code> and <code>patchpilot doctor</code>.
          </li>
          <li>
            The result of <code>getStatus()</code> from the SDK on the affected device: what runs, what waits, the generation and the last
            error.
          </li>
          <li>The platform, React Native version, and whether it is a debug or release build.</li>
          <li>The update and deployment IDs, and the exact command and its error output.</li>
        </ul>
        <CodeBlock code={"patchpilot version\npatchpilot doctor"} />
        <p>
          Never send a private key, an API token or the contents of your <code>.keys</code> folder. PatchPilot will never ask for them. See{" "}
          <Link href="/docs/signing#lost-keys">Lost or leaked keys</Link> if one may have leaked.
        </p>
      </DocSection>
    </DocPage>
  );
}
