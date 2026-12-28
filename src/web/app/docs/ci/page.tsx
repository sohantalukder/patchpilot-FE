import Link from "next/link";

import { CiBoundary } from "../../visuals/ci-boundary";
import { AtAGlance } from "../at-a-glance";
import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { Note } from "../note";
import { docMetadata } from "../doc-metadata";

export const metadata = docMetadata("/docs/ci", "Ship PatchPilot updates from GitHub Actions with least-scope API tokens, protected environments for your signing keys, and pinned actions.");

const tokens = [
  {
    job: "Build and sign the update",
    scopes: "apps:read, artifacts:write, updates:write",
    secrets: "PATCHPILOT_BUILD_TOKEN and the content key",
  },
  {
    job: "Deploy and sign rollout steps",
    scopes: "apps:read, deployments:write",
    secrets: "PATCHPILOT_DEPLOY_TOKEN and the deployment key",
  },
  {
    job: "Store builds (embed, release register)",
    scopes: "apps:read, releases:write",
    secrets: "A third token, only if store builds also run in CI",
  },
];

const leaks = [
  {
    what: "A build token",
    can: "Upload files and draft updates. It cannot sign one, so devices would not accept anything it makes alone.",
  },
  {
    what: "A deploy token",
    can: "Request deployments, prepare steps, and pause or resume deployments. Publishing a step still needs your deployment key, and production still needs a member's approval.",
  },
  {
    what: "A token and the key in the same environment",
    can: "Ship signed content or roll out within what your root and approvals allow. Treat it as a key leak.",
  },
];

const workflow = `name: PatchPilot update

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: patchpilot-update
  cancel-in-progress: false

env:
  PATCHPILOT_API_URL: https://api.example.com
  # Full commit SHA of the PatchPilot source to build the CLI from.
  PATCHPILOT_CLI_COMMIT: "<full commit SHA>"

jobs:
  update:
    runs-on: ubuntu-24.04
    environment: patchpilot-content
    outputs:
      update-id: \${{ steps.create.outputs.update-id }}
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      # Build the CLI from source at a pinned commit.
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          repository: <owner>/<patchpilot source repository>
          ref: \${{ env.PATCHPILOT_CLI_COMMIT }}
          path: .patchpilot-cli
          persist-credentials: false
      - uses: actions/setup-go@d8cbb8045d7f43706b9177cceb36c1f91a6644d5 # v7.1.0
        with:
          go-version-file: .patchpilot-cli/go.mod
      - name: Build the CLI
        run: |
          go -C .patchpilot-cli build -o "$RUNNER_TEMP/bin/patchpilot" ./cmd/patchpilot
          echo "$RUNNER_TEMP/bin" >> "$GITHUB_PATH"
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version-file: .nvmrc
      - run: npm ci
      - run: patchpilot bundle --platform android
      - name: Upload and sign the update
        id: create
        env:
          PATCHPILOT_TOKEN: \${{ secrets.PATCHPILOT_BUILD_TOKEN }}
          CONTENT_KEY: \${{ secrets.PATCHPILOT_CONTENT_KEY }}
        run: |
          umask 077
          key="$RUNNER_TEMP/content.pem"
          trap 'rm -f "$key"' EXIT
          printf '%s\\n' "$CONTENT_KEY" > "$key"
          out=$(patchpilot update create --platform android \\
            --bundle build/patchpilot/android/bundle/index.android.bundle \\
            --assets build/patchpilot/android/assets --key "$key")
          echo "$out"
          id=$(echo "$out" | sed -n 's/^Drafted update \\([^:]*\\):.*/\\1/p')
          test -n "$id"
          echo "update-id=$id" >> "$GITHUB_OUTPUT"

  deploy:
    needs: update
    runs-on: ubuntu-24.04
    environment: patchpilot-deploy
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          repository: <owner>/<patchpilot source repository>
          ref: \${{ env.PATCHPILOT_CLI_COMMIT }}
          path: .patchpilot-cli
          persist-credentials: false
      - uses: actions/setup-go@d8cbb8045d7f43706b9177cceb36c1f91a6644d5 # v7.1.0
        with:
          go-version-file: .patchpilot-cli/go.mod
      - name: Build the CLI
        run: |
          go -C .patchpilot-cli build -o "$RUNNER_TEMP/bin/patchpilot" ./cmd/patchpilot
          echo "$RUNNER_TEMP/bin" >> "$GITHUB_PATH"
      - name: Deploy to staging at 10 percent
        env:
          PATCHPILOT_TOKEN: \${{ secrets.PATCHPILOT_DEPLOY_TOKEN }}
          DEPLOYMENT_KEY: \${{ secrets.PATCHPILOT_DEPLOYMENT_KEY }}
          UPDATE_ID: \${{ needs.update.outputs.update-id }}
        run: |
          umask 077
          key="$RUNNER_TEMP/deployment.pem"
          trap 'rm -f "$key"' EXIT
          printf '%s\\n' "$DEPLOYMENT_KEY" > "$key"
          out=$(patchpilot deploy create --update "$UPDATE_ID" --channel staging --max-percent 100)
          echo "$out"
          dep=$(echo "$out" | sed -n 's/^Deployment \\([^:]*\\):.*/\\1/p')
          test -n "$dep"
          patchpilot deploy step "$dep" --percent 10 --key "$key"`;

export default function CiPage() {
  return (
    <DocPage href="/docs/ci">
      <Note title="Getting the CLI">
        The workflow below builds the <code>patchpilot</code> CLI from the PatchPilot source with Go at a commit you pin. Ask{" "}
        <Link href="/support">Support</Link> for access to the CLI.
      </Note>
      <AtAGlance
        items={[
          "Two jobs, each with its own API token and its own key, so neither can do the other's work.",
          "The update job signs with the content key. The deploy job signs rollout steps with the deployment key.",
          "The deploy job waits for a reviewer, and the person who pushed cannot approve it.",
          "Leave roots:write out of CI. Pushing a trust root belongs on the machine with your root keys.",
          "Pin every action and the CLI source to a full commit SHA.",
        ]}
      />

      <DocSection id="how-it-works" title="How the pipeline is split">
        <p>
          An update needs two signatures: your content key signs what it contains and your deployment key signs where it goes. The pipeline
          keeps that split. One job builds the update and signs it with the content key. A second job, which a person has to approve, creates
          the deployment and signs the rollout step with the deployment key. Each job gets its own API token with only the scopes it uses,
          so neither token can do the other job&apos;s work.
        </p>
        <CiBoundary />
        <p>
          The CLI reads <code>PATCHPILOT_API_URL</code> and <code>PATCHPILOT_TOKEN</code> from the environment, so CI never runs{" "}
          <code>patchpilot login</code>. It needs <code>patchpilot.json</code> from your repository, which <code>patchpilot init</code>{" "}
          wrote (see the <Link href="/docs/quickstart#init">Quickstart</Link>). Signing happens on the runner: the CLI reads the private
          key from a file and sends PatchPilot only signatures. The API refuses any request that contains a private key.
        </p>
      </DocSection>

      <DocSection id="tokens" title="One token per job, least scope">
        <p>
          An owner or admin creates tokens in the console under the organization&apos;s API tokens. The secret starts with{" "}
          <code>ppat_</code> and is shown once. A token lasts between 1 and 365 days; the console suggests 90. Leave out{" "}
          <code>roots:write</code>: pushing a new trust root belongs on the machine that holds your root keys, not in CI.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Job</th>
                <th scope="col">Scopes</th>
                <th scope="col">Secrets</th>
              </tr>
            </thead>
            <tbody>
              {tokens.map((t) => (
                <tr key={t.job}>
                  <td>{t.job}</td>
                  <td>
                    <code>{t.scopes}</code>
                  </td>
                  <td>{t.secrets}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <code>patchpilot doctor</code> checks for <code>apps:read</code> and <code>releases:write</code>, so it reports a failure with the
          build or deploy token. Run it locally, not in these jobs.
        </p>
      </DocSection>

      <DocSection id="environments" title="Protected environments for the keys">
        <p>In the repository settings, create two GitHub environments and store each job&apos;s secrets in its own environment only:</p>
        <ul>
          <li>
            <code>patchpilot-content</code>: <code>PATCHPILOT_BUILD_TOKEN</code> and <code>PATCHPILOT_CONTENT_KEY</code>. Limit its
            deployment branches to <code>main</code>.
          </li>
          <li>
            <code>patchpilot-deploy</code>: <code>PATCHPILOT_DEPLOY_TOKEN</code> and <code>PATCHPILOT_DEPLOYMENT_KEY</code>. Limit it to{" "}
            <code>main</code>, add required reviewers and turn on preventing self-review, so the person who pushed cannot approve their own
            rollout.
          </li>
        </ul>
        <p>
          A key secret holds the whole PEM file, including its <code>BEGIN</code> and <code>END</code> lines. Environment secrets reach only
          the jobs that name that environment, and the deploy job waits until a reviewer approves it. The CLI refuses a key file other users
          can read, which is why the workflow writes it with <code>umask 077</code>.
        </p>
      </DocSection>

      <DocSection id="workflow" title="Example workflow">
        <p>
          Save this as <code>.github/workflows/patchpilot.yml</code>. It builds an Android update on every push to <code>main</code>, signs
          it, and after approval rolls it out to 10 percent of <code>staging</code>. Repeat the platform steps with{" "}
          <code>--platform ios</code> for iOS.
        </p>
        <CodeBlock code={workflow} label="patchpilot.yml" />
        <p>
          Every action is pinned to a full commit SHA, with its tag in a comment. Replace the two placeholders: the commit of the PatchPilot
          source to build the CLI from, and its repository. The CLI has no <code>--json</code> output, so the workflow reads the update
          and deployment IDs from its printed lines and fails if it finds none.
        </p>
        <p>
          A deployment to <code>production</code> waits for approval in the console, and{" "}
          <code>deploy step</code> fails until it has one. Members approve, never tokens, and the member who created the deploy token cannot
          approve deployments it requests. For production, let the workflow request the deployment, approve it in the console, then run the
          steps from a separate manual workflow in the same environment. See <Link href="/docs/rollouts">Rollouts and health</Link>.
        </p>
      </DocSection>

      <DocSection id="hardening" title="Workflow rules">
        <ul>
          <li>
            Set <code>permissions: contents: read</code> at the top so the job&apos;s GitHub token can only read the repository.
          </li>
          <li>
            Never use <code>pull_request_target</code>, and never run these jobs on pull requests. Code from a pull request must not run in a
            job that can see your keys.
          </li>
          <li>Pin every action and the CLI source to a full commit SHA. Tags can be moved.</li>
          <li>
            Check out with <code>persist-credentials: false</code> so later steps cannot reuse the GitHub token.
          </li>
          <li>Never echo a key or token. The CLI does not print the token, and GitHub masks secrets it knows about, but only exact matches.</li>
          <li>
            Keep <code>concurrency</code> so two pushes do not create deployments at the same time.
          </li>
        </ul>
      </DocSection>

      <DocSection id="rotation" title="Rotating tokens">
        <p>Tokens expire, so rotate before that, and at once if one may have leaked:</p>
        <ol>
          <li>Create a new token with the same scopes.</li>
          <li>Replace the secret in the GitHub environment.</li>
          <li>Run the workflow and check that it passes.</li>
          <li>
            Revoke the old token in the console. Revoking takes effect immediately. The token list shows each token&apos;s prefix and when
            it was last used, so you can confirm the old one has stopped.
          </li>
        </ol>
        <p>
          Signing keys rotate through a new trust root, which is a separate procedure. See{" "}
          <Link href="/docs/signing#rotation">Signing and keys</Link>.
        </p>
      </DocSection>

      <DocSection id="leaks" title="If a token leaks">
        <p>
          Revoke it in the console first, then replace it as above. Tokens start with <code>ppat_</code>, so you can search logs and
          repositories for that prefix. Then check the organization&apos;s audit log for actions you did not make.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">What leaked</th>
                <th scope="col">What someone could do with it</th>
              </tr>
            </thead>
            <tbody>
              {leaks.map((l) => (
                <tr key={l.what}>
                  <td>{l.what}</td>
                  <td>{l.can}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          If a key leaked too, rotate it as described in <Link href="/docs/signing#lost-keys">Signing and keys</Link> and pause any
          deployment you did not start.
        </p>
      </DocSection>
    </DocPage>
  );
}
