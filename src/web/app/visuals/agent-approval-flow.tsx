import { Arrow, Diagram, box, label, note, strong, tag } from "./diagram";

const agent = "fill-neutral-soft stroke-neutral";
const person = "fill-warning-soft stroke-warning";
const device = "fill-success-soft stroke-success";

function Wide(head: string) {
  return (
    <>
      <rect x="1" y="20" width="250" height="168" rx="10" className={agent} />
      <text x="17" y="50" className={label}>AI agent</text>
      <text x="17" y="70" className={note}>Claude Code, Codex</text>
      <text x="17" y="88" className={note}>or any MCP client</text>
      <text x="17" y="120" className={strong}>reads status</text>
      <text x="17" y="138" className={strong}>requests a deployment</text>
      <text x="17" y="170" className={note}>holds no signing key</text>

      <rect x="355" y="20" width="250" height="150" rx="10" className={box} />
      <text x="371" y="50" className={label}>PatchPilot</text>
      <text x="371" y="70" className={note}>same token scopes and audit</text>
      <text x="371" y="104" className={strong}>keeps the request</text>
      <text x="371" y="122" className={strong}>nothing published yet</text>

      <rect x="709" y="20" width="250" height="150" rx="10" className={device} />
      <text x="725" y="50" className={label}>Devices</text>
      <text x="725" y="70" className={note}>your app with the SDK</text>
      <text x="725" y="104" className={strong}>verify each signed step</text>
      <text x="725" y="154" className={note}>or keep the current version</text>

      <rect x="250" y="240" width="220" height="130" rx="10" className={person} />
      <text x="266" y="270" className={label}>Approver</text>
      <text x="266" y="290" className={note}>another member,</text>
      <text x="266" y="307" className={note}>in the console</text>
      <text x="266" y="332" className={strong}>approves deployments</text>
      <text x="266" y="350" className={strong}>on protected channels</text>

      <rect x="490" y="240" width="220" height="130" rx="10" className={person} />
      <text x="506" y="270" className={label}>You, with the CLI</text>
      <text x="506" y="290" className={note}>your deployment key</text>
      <text x="506" y="324" className={strong}>sign and publish</text>
      <text x="506" y="342" className={strong}>each rollout step</text>

      <text x="303" y="85" textAnchor="middle" className={tag}>1 request</text>
      <Arrow d="M254 95H350" len={100} head={head} />
      <text x="368" y="210" className={tag}>2 approve</text>
      <Arrow d="M360 236V175" len={64} head={head} delay={0.3} />
      <text x="582" y="210" textAnchor="end" className={tag}>3 sign, publish</text>
      <Arrow d="M590 236V175" len={64} head={head} delay={0.6} />
      <text x="657" y="85" textAnchor="middle" className={tag}>4 signed</text>
      <Arrow d="M608 95H704" len={100} head={head} delay={0.9} />
    </>
  );
}

function Narrow(head: string) {
  return (
    <>
      <rect x="1" y="1" width="358" height="120" rx="10" className={agent} />
      <text x="17" y="30" className={label}>AI agent</text>
      <text x="17" y="50" className={note}>Claude Code, Codex or any MCP client</text>
      <text x="17" y="80" className={strong}>reads status, requests a deployment</text>
      <text x="17" y="104" className={note}>holds no signing key</text>

      <Arrow d="M180 125V175" len={54} head={head} />
      <text x="192" y="154" className={tag}>1 request</text>

      <rect x="1" y="180" width="358" height="100" rx="10" className={box} />
      <text x="17" y="209" className={label}>PatchPilot</text>
      <text x="17" y="233" className={strong}>keeps the request</text>
      <text x="17" y="257" className={note}>nothing published yet</text>

      <Arrow d="M180 335V285" len={54} head={head} delay={0.3} />
      <text x="192" y="314" className={tag}>2 approve · 3 sign</text>

      <rect x="1" y="340" width="172" height="120" rx="10" className={person} />
      <text x="15" y="368" className={label}>Approver</text>
      <text x="15" y="388" className={note}>another member</text>
      <text x="15" y="418" className={strong}>approves protected</text>
      <text x="15" y="436" className={strong}>channels</text>

      <rect x="187" y="340" width="172" height="120" rx="10" className={person} />
      <text x="201" y="368" className={label}>You, with the CLI</text>
      <text x="201" y="388" className={note}>your deployment key</text>
      <text x="201" y="418" className={strong}>sign and publish</text>
      <text x="201" y="436" className={strong}>each step</text>

      <Arrow d="M180 465V515" len={54} head={head} delay={0.6} />
      <text x="192" y="494" className={tag}>4 signed steps</text>

      <rect x="1" y="520" width="358" height="100" rx="10" className={device} />
      <text x="17" y="549" className={label}>Devices</text>
      <text x="17" y="573" className={strong}>verify each signed step</text>
      <text x="17" y="597" className={note}>or keep the current version</text>
    </>
  );
}

/** What an AI agent can do through `patchpilot mcp` and what stays with people: approval and signing. */
export function AgentApprovalFlow() {
  return (
    <Diagram
      id="agent-approval"
      title="How an AI agent's deployment request reaches devices"
      desc="An AI agent reads status and requests a deployment. PatchPilot keeps the request. On a protected channel another member approves it, then a person signs and publishes each step with the CLI and the deployment key. Only signed steps reach devices."
      wide={{ viewBox: "0 0 960 372", draw: Wide }}
      narrow={{ viewBox: "0 0 360 622", draw: Narrow }}
      caption={
        <>
          The agent can read and request. It holds no signing key, so its request changes nothing on devices until a person approves it (on a
          protected channel) and signs and publishes each step with the CLI.
        </>
      }
      text={
        <ol>
          <li>The agent (Claude Code, Codex or any MCP client) reads status and requests a deployment with your API token.</li>
          <li>PatchPilot keeps the request. Nothing is published.</li>
          <li>On a protected channel, another member approves the deployment in the console.</li>
          <li>You sign and publish each rollout step with the CLI and your deployment key.</li>
          <li>Devices install only signed, published steps, and otherwise keep the version they have.</li>
        </ol>
      }
    />
  );
}
