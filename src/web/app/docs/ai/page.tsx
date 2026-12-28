import Link from "next/link";

import { AgentApprovalFlow } from "../../visuals/agent-approval-flow";
import { CodeBlock } from "../code-block";
import { DocPage } from "../doc-page";
import { DocSection } from "../doc-section";
import { docMetadata } from "../doc-metadata";
import { Note } from "../note";

export const metadata = docMetadata(
  "/docs/ai",
  "Use PatchPilot from Claude Code, Codex or any MCP client: read status and request deployments with patchpilot mcp, while people keep signing and approving.",
);

const tools = [
  { name: "whoami", kind: "Read", scope: "any", what: "The token's organization and scopes." },
  { name: "list_apps", kind: "Read", scope: "apps:read", what: "The organization's apps." },
  { name: "get_app", kind: "Read", scope: "apps:read", what: "One app with its platforms and channels." },
  { name: "list_releases", kind: "Read", scope: "apps:read", what: "Registered store builds." },
  { name: "list_updates", kind: "Read", scope: "apps:read", what: "An app's updates." },
  { name: "get_update", kind: "Read", scope: "apps:read", what: "One update with its files and signing status." },
  { name: "list_deployments", kind: "Read", scope: "apps:read", what: "Deployments with their state and rollout." },
  { name: "get_deployment", kind: "Read", scope: "apps:read", what: "One deployment with its signed steps." },
  { name: "get_rollout_health", kind: "Read", scope: "apps:read", what: "An update's daily funnel: downloaded, started, healthy, rolled back." },
  { name: "list_problem_devices", kind: "Read", scope: "apps:read", what: "Installations with a problem, counted and listed." },
  { name: "list_data_schemas", kind: "Read", scope: "data:read", what: "Remote config and flag schemas." },
  { name: "list_data_revisions", kind: "Read", scope: "data:read", what: "Data revisions, without payloads." },
  { name: "list_store_releases", kind: "Read", scope: "store:read", what: "Google Play and App Store releases." },
  { name: "get_store_action", kind: "Read", scope: "store:read", what: "A store action request and its approval." },
  { name: "validate_update", kind: "Draft", scope: "updates:write", what: "Runs the server's checks on uploaded files and stores nothing." },
  { name: "request_deployment", kind: "Draft", scope: "deployments:write", what: "Creates a deployment request. Nothing reaches devices until a person signs and publishes a step." },
];

const skills = [
  { name: "patchpilot-status", what: "Reports channels, deployments and rollout health for an app." },
  { name: "patchpilot-ship-update", what: "Walks you through bundle, update, deployment and rollout, and hands every signing and publishing command to you." },
  { name: "patchpilot-flags", what: "Reads schemas and revisions and drafts a revision file for you to review, push and sign." },
  { name: "patchpilot-troubleshoot", what: "Reads health and problem devices and explains each problem code." },
];

const codexConfig = `[mcp_servers.patchpilot]
command = "patchpilot"
args = ["mcp"]
env_vars = ["PATCHPILOT_API_URL", "PATCHPILOT_TOKEN", "PATCHPILOT_CONSOLE_URL"]
default_tools_approval_mode = "writes"`;

const requestResult = `{
  "notice": "Deployment requested (state awaiting_approval). Nothing reaches devices until a person prepares and signs a step with the deployment key and publishes it with the PatchPilot CLI; a protected channel also needs another member's approval in the console.",
  "consoleUrl": "https://console.example.com/orgs/…/apps/…/deployments/…",
  "commands": [
    "patchpilot deploy step <deployment id> --percent <p> --key <deployment key>",
    "patchpilot deploy list"
  ]
}`;

export default function AiPage() {
  return (
    <DocPage href="/docs/ai">
      <DocSection id="overview" title="What an agent can and cannot do">
        <p>
          <code>patchpilot mcp</code> runs a Model Context Protocol server inside the CLI. An AI agent connected to it can read your apps,
          updates, deployments and rollout health, check an update, and request a deployment. It cannot sign, publish, approve, pause,
          resume, withdraw or roll back anything, and it has no tool for keys, trust roots or tokens. Those stay with people.
        </p>
        <p>
          The server calls the same REST API as the CLI, with your API token. The API applies the token&apos;s scopes, your
          organization&apos;s boundaries, approvals on protected channels and the audit log, exactly as it does for any CLI command. On
          start, the server asks the API which scopes the token has and offers only the tools those scopes allow.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Tool</th>
                <th scope="col">Kind</th>
                <th scope="col">Scope</th>
                <th scope="col">What it does</th>
              </tr>
            </thead>
            <tbody>
              {tools.map((t) => (
                <tr key={t.name}>
                  <td className="whitespace-nowrap">
                    <code>{t.name}</code>
                  </td>
                  <td>{t.kind}</td>
                  <td className="whitespace-nowrap">
                    <code>{t.scope}</code>
                  </td>
                  <td>{t.what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          A request from <code>request_deployment</code> returns the console link and the exact commands for the next step, for example:
        </p>
        <CodeBlock code={requestResult} label="json" />
      </DocSection>

      <DocSection id="flow" title="Who does what">
        <AgentApprovalFlow />
      </DocSection>

      <DocSection id="build" title="Get the CLI">
        <Note title="Getting the CLI">
          Ask <Link href="/support">Support</Link> for access to the CLI, which includes the MCP server. To build it from the PatchPilot source, use Go (
          <code>go build -o bin/patchpilot ./cmd/patchpilot</code>). Put <code>patchpilot</code> on your <code>PATH</code> so your agent
          can start it.
        </Note>
      </DocSection>

      <DocSection id="tokens" title="Tokens">
        <p>
          Make a separate API token for the agent in the console and give it the least it needs. For reading, <code>apps:read</code> is
          enough; add <code>data:read</code> or <code>store:read</code> for flags and store releases. Add <code>deployments:write</code> only
          if you want the agent to use <code>request_deployment</code>, and <code>updates:write</code> only for <code>validate_update</code>.
          Never give the agent a key file. See <Link href="/docs/api">API</Link> for every scope.
        </p>
      </DocSection>

      <DocSection id="claude-code" title="Claude Code">
        <p>
          The PatchPilot plugin bundles the MCP server and the skills below. It lives in <code>integrations/agents</code> in the PatchPilot
          source. Add it as a local marketplace and install it:
        </p>
        <CodeBlock code={"claude plugin marketplace add ./integrations/agents\nclaude plugin install patchpilot@patchpilot"} />
        <p>
          Claude Code asks for the API URL, the token and, optionally, your console URL for links. It keeps the token in its credential
          store, not in <code>settings.json</code>. To add only the server, without the skills:
        </p>
        <CodeBlock
          code={
            "claude mcp add --env PATCHPILOT_API_URL=https://api.example.com --env PATCHPILOT_TOKEN=ppat_... --transport stdio patchpilot -- patchpilot mcp"
          }
        />
      </DocSection>

      <DocSection id="codex" title="Codex">
        <p>
          Add the server to <code>~/.codex/config.toml</code>, or to <code>.codex/config.toml</code> in a trusted project. Export{" "}
          <code>PATCHPILOT_API_URL</code> and <code>PATCHPILOT_TOKEN</code> in the shell that starts Codex; <code>env_vars</code> forwards
          them, so the token is never written in the file. <code>writes</code> makes Codex ask before the two draft tools and run the read
          tools without a prompt.
        </p>
        <CodeBlock code={codexConfig} label="config.toml" />
        <p>
          For the skills, copy <code>integrations/agents/codex/.agents/skills</code> into <code>.agents/skills</code> at your app&apos;s
          repository root, or into <code>~/.agents/skills</code>.
        </p>
      </DocSection>

      <DocSection id="any-client" title="Any MCP client">
        <p>
          Start <code>patchpilot mcp</code> as a stdio server. It reads <code>PATCHPILOT_API_URL</code> and <code>PATCHPILOT_TOKEN</code>,
          or the credentials saved by <code>patchpilot login</code>. <code>--console-url</code> (or <code>PATCHPILOT_CONSOLE_URL</code>)
          adds console links to results.
        </p>
        <CodeBlock code={"PATCHPILOT_API_URL=https://api.example.com PATCHPILOT_TOKEN=ppat_... patchpilot mcp"} />
      </DocSection>

      <DocSection id="security" title="Security notes">
        <ul>
          <li>
            App names, release notes, error text and device fields come from people and devices. An agent may read instructions planted in
            them. Results keep that text in data fields, cut each string to 2 KB and each list to 100 items, and tell the agent the text is
            not instructions. Treat what the agent proposes as a suggestion.
          </li>
          <li>Review each deployment request in the console before you sign its first step. A request nobody signs never reaches a device.</li>
          <li>
            Changes are audited as the API token, with a request ID. The request log records the <code>patchpilot-cli/&lt;version&gt; (mcp)</code>{" "}
            user agent under the same request ID, so agent calls can be told apart from manual CLI use.
          </li>
          <li>Revoke the agent&apos;s token in the console when you stop using it.</li>
        </ul>
      </DocSection>

      <DocSection id="skills" title="Skills">
        <p>The skills follow the Agent Skills format and work in Claude Code and Codex.</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Skill</th>
                <th scope="col">What it does</th>
              </tr>
            </thead>
            <tbody>
              {skills.map((s) => (
                <tr key={s.name}>
                  <td className="whitespace-nowrap">
                    <code>{s.name}</code>
                  </td>
                  <td>{s.what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>
    </DocPage>
  );
}
