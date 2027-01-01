import Link from "next/link";

import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { Note } from "../note";
import { commands } from "./commands";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata("/docs/cli", "Every patchpilot CLI command and flag: login, init, doctor, release, embed, bundle, keys, root, sign, update, deploy, data, store, ui, symbols and monitor.");

export default function CliPage() {
  return (
    <DocPage href="/docs/cli">
      <DocSection id="overview" title="Overview">
        <p>
          The CLI talks to the customer REST API with an organization API token and does everything that touches a signing key. It reads
          keys from files on your machine and only ever sends public keys and signatures. Run <code>patchpilot help</code> for the summary
          below.
        </p>
        <Note title="Getting the CLI">
          Ask <Link href="/support">Support</Link> for access to the CLI. To build it from the PatchPilot source, use
          Go: <code>go build -o bin/patchpilot ./cmd/patchpilot</code>.
        </Note>
      </DocSection>

      <DocSection id="ci" title="Credentials and CI">
        <p>
          Locally, <code>patchpilot login</code> saves the token. In CI, set these two variables instead and do not run{" "}
          <code>login</code>:
        </p>
        <CodeBlock code={"PATCHPILOT_API_URL=https://api.example.com\nPATCHPILOT_TOKEN=ppat_..."} label="env" />
        <p>
          Give each token only the scopes its job needs: <code>apps:read</code>, <code>releases:write</code>, <code>artifacts:write</code>,{" "}
          <code>roots:write</code>, <code>updates:write</code>, <code>deployments:write</code>, <code>symbols:write</code>. Commands that work on a project read{" "}
          <code>patchpilot.json</code> from <code>--dir</code>, which defaults to the current folder.{" "}
          <Link href="/docs/ci">GitHub Actions</Link> has a full workflow with one token per job.
        </p>
      </DocSection>

      <DocSection id="exit-codes" title="Exit codes">
        <ul>
          <li>
            <code>0</code>: the command succeeded.
          </li>
          <li>
            <code>1</code>: the command ran and failed, for example the API refused it. The reason is printed on standard error.
          </li>
          <li>
            <code>2</code>: the command line was wrong, such as an unknown command or a missing flag. The usage is printed.
          </li>
        </ul>
      </DocSection>

      {commands.map((c) => (
        <DocSection key={c.id} id={c.id} title={c.id.replace("-", " ")}>
          <CodeBlock code={c.usage} />
          <p>{c.about}</p>
          {c.flags.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Flag</th>
                    <th scope="col">Meaning</th>
                  </tr>
                </thead>
                <tbody>
                  {c.flags.map((f) => (
                    <tr key={f.name}>
                      <td className="whitespace-nowrap">
                        <code>{f.name}</code>
                      </td>
                      <td>{f.about}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </DocSection>
      ))}

      <DocSection id="safety" title="What the CLI checks before it signs">
        <ul>
          <li>
            <code>update create</code> signs the server&apos;s draft only if it lists exactly the files it uploaded, for this app, platform
            and runtime.
          </li>
          <li>
            <code>deploy sign</code> refuses a step that names another deployment, app, update, data revision, schema or channel, that does not match the step the
            API describes, or whose rollout is above the deployment&apos;s approved maximum.
          </li>
          <li>
            <code>data sign</code> refuses a revision whose values, flags or resource paths differ from your data file, or that is for another
            app, platform or schema.
          </li>
          <li>The CLI refuses to sign with a key file that other users can read.</li>
        </ul>
      </DocSection>

      <DocSection id="not-supported" title="What the CLI does not do">
        <p>
          There is no <code>--json</code> output, no <code>--dry-run</code>, and no CLI command for approvals or guardrails. Approvals are
          given in the console by a signed-in member, never by a token. Guardrails are set on the deployment page in the console.
        </p>
      </DocSection>
    </DocPage>
  );
}
