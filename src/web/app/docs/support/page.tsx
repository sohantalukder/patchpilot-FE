import type { Metadata } from "next";
import Link from "next/link";

import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";

export const metadata: Metadata = {
  title: "Support · PatchPilot docs",
  description: "How to get help with PatchPilot: GitHub issues and Discord, and what to include in a report.",
};

export default function SupportPage() {
  return (
    <DocPage href="/docs/support">
      <DocSection id="status" title="Where things stand">
        <p>
          PatchPilot is in development and not open for sign-ups, so there is no public support channel yet. These docs are the help that
          exists today. The two channels below are planned, and this page will link to them once they open.
        </p>
      </DocSection>

      <DocSection id="issues" title="GitHub issues">
        <p>
          <strong>Coming soon.</strong> A public GitHub repository for bug reports and feature requests has not been created yet. When it
          is, this section will link to it.
        </p>
      </DocSection>

      <DocSection id="discord" title="Discord">
        <p>
          <strong>Coming soon.</strong> There is no PatchPilot Discord server yet. When there is, the invite will be posted here.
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
