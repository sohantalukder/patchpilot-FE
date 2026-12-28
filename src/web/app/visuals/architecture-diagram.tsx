import { Arrow, Diagram, chip, chipText, label, note, strong, tag, zone } from "./diagram";

const legend = (y: number) => (
  <>
    <path d={`M1 ${y - 4}H31`} className="fill-none stroke-muted-foreground [stroke-dasharray:6_5]" />
    <text x="40" y={y} className={note}>
      dashed line: a trust boundary
    </text>
  </>
);

function Wide(head: string) {
  return (
    <>
      <rect x="1" y="50" width="178" height="260" rx="10" className={zone} />
      <text x="17" y="82" className={label}>Your machine</text>
      <text x="17" y="104" className={note}>PatchPilot CLI</text>
      <rect x="17" y="130" width="146" height="34" rx="4" className={chip} />
      <text x="29" y="152" className={chipText}>signing keys</text>
      <text x="17" y="262" className={note}>keys never leave</text>
      <text x="17" y="280" className={note}>your machine or CI</text>

      <rect x="261" y="50" width="178" height="260" rx="10" className={zone} />
      <text x="277" y="82" className={label}>PatchPilot</text>
      {["API", "console", "worker"].map((s, i) => (
        <g key={s}>
          <rect x="277" y={104 + i * 38} width="146" height="30" rx="4" className="fill-muted" />
          <text x="289" y={124 + i * 38} className="fill-foreground font-mono text-[length:calc(var(--dg,1)*13.5px)]">{s}</text>
        </g>
      ))}
      <text x="277" y="262" className={note}>holds no signing key</text>
      <text x="277" y="280" className={note}>cannot publish alone</text>

      <rect x="521" y="50" width="178" height="260" rx="10" className={zone} />
      <text x="537" y="82" className={label}>Storage</text>
      <text x="537" y="104" className={note}>signed files</text>
      <text x="537" y="262" className={note}>served by short-lived</text>
      <text x="537" y="280" className={note}>download links</text>

      <rect x="781" y="50" width="178" height="260" rx="10" className={zone} />
      <text x="797" y="82" className={label}>Device</text>
      <text x="797" y="104" className={note}>your app with the SDK</text>
      <text x="797" y="150" className={strong}>checks both</text>
      <text x="797" y="168" className={strong}>signatures</text>
      <text x="797" y="262" className={note}>falls back to the</text>
      <text x="797" y="280" className={note}>store build</text>

      <text x="220" y="125" textAnchor="middle" className={tag}>signed</text>
      <text x="220" y="142" textAnchor="middle" className={tag}>update</text>
      <Arrow d="M182 150H256" len={80} head={head} />
      <text x="220" y="205" textAnchor="middle" className={tag}>signed</text>
      <text x="220" y="222" textAnchor="middle" className={tag}>step</text>
      <Arrow d="M182 230H256" len={80} head={head} delay={0.3} />
      <text x="480" y="170" textAnchor="middle" className={tag}>stores</text>
      <Arrow d="M442 180H516" len={80} head={head} delay={0.6} />
      <text x="740" y="170" textAnchor="middle" className={tag}>download</text>
      <Arrow d="M702 180H776" len={80} head={head} delay={0.9} />
      <text x="610" y="18" textAnchor="middle" className={tag}>check</text>
      <Arrow d="M870 50V24H350V46" len={580} head={head} delay={0.9} />
      {legend(334)}
    </>
  );
}

function Narrow(head: string) {
  return (
    <>
      <rect x="1" y="1" width="316" height="130" rx="10" className={zone} />
      <text x="17" y="30" className={label}>Your machine</text>
      <text x="17" y="50" className={note}>PatchPilot CLI</text>
      <rect x="17" y="64" width="120" height="30" rx="4" className={chip} />
      <text x="27" y="84" className={chipText}>signing keys</text>
      <text x="17" y="118" className={note}>keys never leave your machine or CI</text>

      <Arrow d="M159 135V195" len={64} head={head} />
      <text x="172" y="160" className={tag}>signed update</text>
      <text x="172" y="176" className={tag}>signed step</text>

      <rect x="1" y="200" width="316" height="150" rx="10" className={zone} />
      <text x="17" y="229" className={label}>PatchPilot</text>
      {[
        ["API", 17, 70],
        ["console", 95, 90],
        ["worker", 193, 90],
      ].map(([s, x, w]) => (
        <g key={s}>
          <rect x={x} y="244" width={w} height="28" rx="4" className="fill-muted" />
          <text x={Number(x) + 10} y="263" className="fill-foreground font-mono text-[length:calc(var(--dg,1)*13.5px)]">{s}</text>
        </g>
      ))}
      <text x="17" y="302" className={note}>holds no signing key</text>
      <text x="17" y="322" className={note}>cannot publish alone</text>

      <Arrow d="M159 354V404" len={54} head={head} delay={0.3} />
      <text x="172" y="384" className={tag}>stores</text>

      <rect x="1" y="410" width="316" height="100" rx="10" className={zone} />
      <text x="17" y="439" className={label}>Storage</text>
      <text x="17" y="461" className={note}>signed files</text>
      <text x="17" y="481" className={note}>served by short-lived download links</text>

      <Arrow d="M159 514V564" len={54} head={head} delay={0.6} />
      <text x="172" y="544" className={tag}>download</text>

      <rect x="1" y="570" width="316" height="150" rx="10" className={zone} />
      <text x="17" y="599" className={label}>Device</text>
      <text x="17" y="621" className={note}>your app with the SDK</text>
      <text x="17" y="651" className={strong}>checks both signatures</text>
      <text x="17" y="681" className={note}>falls back to the store build</text>

      <Arrow d="M319 645H340V275H321" len={410} head={head} delay={0.9} />
      <text x="354" y="460" textAnchor="middle" transform="rotate(-90 354 460)" className={tag}>check</text>
      {legend(752)}
    </>
  );
}

/** Where PatchPilot runs, who holds the keys, and how an update reaches a device. */
export function ArchitectureDiagram() {
  return (
    <Diagram
      id="architecture"
      title="How PatchPilot fits together"
      desc="Four parts, each inside its own trust boundary: your machine, PatchPilot, storage and the device. Your machine sends a signed update and a signed step to PatchPilot, which stores the files. The device checks with PatchPilot, downloads from storage and checks both signatures."
      wide={{ viewBox: "0 0 960 340", draw: Wide }}
      narrow={{ viewBox: "0 0 360 760", draw: Narrow }}
      caption="You sign on your machine with keys that never leave it. PatchPilot stores and serves what you signed but holds no signing key. The device checks both signatures and falls back to the store build when they do not match."
      text={
        <ol>
          <li>Your machine: the CLI signs each update and each rollout step with your keys. The keys stay on your machine or in your CI.</li>
          <li>PatchPilot: the API, console and worker take the signed update and the signed step and store the files. PatchPilot holds no signing key.</li>
          <li>Storage: the signed files, served through short-lived download links.</li>
          <li>Device: the SDK checks with PatchPilot, downloads the files, checks both signatures, and falls back to the store build if anything fails.</li>
        </ol>
      }
    />
  );
}
