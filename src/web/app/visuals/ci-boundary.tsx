import { Arrow, Diagram, box, label, note, strong, tag, zone } from "./diagram";

/** Status shape for "waits for a reviewer": a clock, beside the word. */
const Waiting = ({ x, y }: { x: number; y: number }) => (
  <g>
    <circle cx={x} cy={y} r="8" className="fill-warning-soft stroke-warning" />
    <path d={`M${x} ${y - 4}V${y}H${x + 3}`} className="fill-none stroke-warning [stroke-width:1.5]" />
  </g>
);

const update = ["build token: apps:read,", "artifacts:write, updates:write", "content key from a secret", "runs on main only"];
const deploy = ["deploy token: apps:read,", "deployments:write", "deployment key from a secret"];

function Job({ x, y, w, env, name, lines, wait }: { x: number; y: number; w: number; env: string; name: string; lines: string[]; wait?: boolean }) {
  return (
    <>
      <rect x={x} y={y} width={w} height="220" rx="8" className={zone} />
      <text x={x + 16} y={y + 24} className={tag}>{env}</text>
      <text x={x + 16} y={y + 50} className={label}>{name}</text>
      {lines.map((l, i) => (
        <text key={l} x={x + 16} y={y + 76 + i * 20} className={note}>{l}</text>
      ))}
      {wait && (
        <>
          <Waiting x={x + 24} y={y + 180} />
          <text x={x + 40} y={y + 185} className={strong}>Waits for a reviewer</text>
          <text x={x + 16} y={y + 205} className={note}>who did not push the change</text>
        </>
      )}
    </>
  );
}

function Wide(head: string) {
  return (
    <>
      <rect x="1" y="1" width="700" height="280" rx="10" className="fill-none stroke-input" />
      <text x="17" y="28" className={label}>GitHub Actions</text>
      <Job x={17} y={44} w={300} env="patchpilot-content" name="Job: update" lines={update} />
      <text x="351" y="128" textAnchor="middle" className={tag}>update</text>
      <text x="351" y="145" textAnchor="middle" className={tag}>ID</text>
      <Arrow d="M320 154H381" len={64} head={head} />
      <Job x={385} y={44} w={300} env="patchpilot-deploy" name="Job: deploy" lines={deploy} wait />

      <rect x="761" y="44" width="198" height="220" rx="10" className={box} />
      <text x="777" y="72" className={label}>PatchPilot</text>
      <text x="777" y="98" className={note}>gets signatures,</text>
      <text x="777" y="116" className={note}>never private keys</text>
      <text x="777" y="142" className={note}>refuses any request</text>
      <text x="777" y="160" className={note}>with a private key</text>

      <text x="731" y="128" textAnchor="middle" className={tag}>signed</text>
      <text x="731" y="145" textAnchor="middle" className={tag}>step</text>
      <Arrow d="M688 154H757" len={72} head={head} delay={0.35} />
      <text x="480" y="297" textAnchor="middle" className={tag}>signed update</text>
      <Arrow d="M167 268V302H860V268" len={760} head={head} delay={0.7} />
    </>
  );
}

function Narrow(head: string) {
  return (
    <>
      <rect x="1" y="1" width="358" height="560" rx="10" className="fill-none stroke-input" />
      <text x="17" y="28" className={label}>GitHub Actions</text>
      <Job x={13} y={44} w={310} env="patchpilot-content" name="Job: update" lines={update} />
      <Arrow d="M168 268V286" len={20} head={head} />
      <text x="180" y="281" className={tag}>update ID</text>
      <Job x={13} y={290} w={310} env="patchpilot-deploy" name="Job: deploy" lines={deploy} wait />

      <Arrow d="M168 514V596" len={84} head={head} delay={0.35} />
      <text x="180" y="586" className={tag}>signed step</text>
      <Arrow d="M325 150H341V665H325" len={540} head={head} delay={0.7} />
      <text x="352" y="400" textAnchor="middle" transform="rotate(-90 352 400)" className={tag}>signed update</text>

      <rect x="1" y="600" width="320" height="130" rx="10" className={box} />
      <text x="17" y="628" className={label}>PatchPilot</text>
      <text x="17" y="652" className={note}>gets signatures, never private keys</text>
      <text x="17" y="672" className={note}>refuses any request with a private key</text>
    </>
  );
}

/** The GitHub Actions split: one job per key, each in its own protected environment. */
export function CiBoundary() {
  return (
    <Diagram
      id="ci-boundary"
      title="The CI pipeline, split by key"
      desc="Inside GitHub Actions, the update job runs in the patchpilot-content environment with a build token and the content key, and sends a signed update to PatchPilot. It passes the update ID to the deploy job, which runs in the patchpilot-deploy environment with a deploy token and the deployment key, waits for a reviewer, and sends a signed step to PatchPilot."
      wide={{ viewBox: "0 0 960 310", draw: Wide }}
      narrow={{ viewBox: "0 0 360 734", draw: Narrow }}
      caption="Each job sees only its own token and key, so neither job can do the other's work. PatchPilot receives signatures, never a private key."
      text={
        <ol>
          <li>
            Job update, in the patchpilot-content environment: a build token with apps:read, artifacts:write and updates:write, and the
            content key. It builds the bundle and sends PatchPilot a signed update.
          </li>
          <li>
            Job deploy, in the patchpilot-deploy environment: a deploy token with apps:read and deployments:write, and the deployment key.
            It waits for a reviewer who did not push the change, then sends PatchPilot a signed rollout step.
          </li>
          <li>PatchPilot gets only signatures and refuses any request that contains a private key.</li>
        </ol>
      }
    />
  );
}
