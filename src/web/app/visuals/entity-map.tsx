import { Arrow, Diagram, box, label, note } from "./diagram";

const entities = [
  { name: "Organization", lines: ["owns apps, members,", "tokens and the audit log"] },
  { name: "App", lines: ["one product,", "found by its slug"] },
  { name: "Platforms, runtimes", lines: ["android or ios;", "a native fingerprint"] },
  { name: "Store release", lines: ["one store build,", "a permanent record"] },
  { name: "Update", lines: ["a signed bundle", "for one runtime"] },
  { name: "Deployment", lines: ["one update on one", "target, up to a maximum"] },
  { name: "Channel", lines: ["where a build", "looks for updates"] },
  { name: "Rollout steps", lines: ["0.01 to 100 percent,", "each one signed"] },
];

function Wide(head: string) {
  return (
    <>
      {entities.map((e, i) => {
        const x = 1 + (i % 4) * 250;
        const y = i < 4 ? 1 : 181;
        return (
          <g key={e.name}>
            <rect x={x} y={y} width="208" height="100" rx="10" className={box} />
            <text x={x + 16} y={y + 30} className={label}>{e.name}</text>
            <text x={x + 16} y={y + 56} className={note}>{e.lines[0]}</text>
            <text x={x + 16} y={y + 74} className={note}>{e.lines[1]}</text>
            {i % 4 < 3 && <Arrow d={`M${x + 211} ${y + 50}H${x + 246}`} len={38} head={head} delay={i * 0.12} />}
          </g>
        );
      })}
      <Arrow d="M855 104V140H105V177" len={830} head={head} delay={0.4} />
    </>
  );
}

function Narrow(head: string) {
  return (
    <>
      {entities.map((e, i) => {
        const y = 1 + i * 78;
        return (
          <g key={e.name}>
            <rect x="1" y={y} width="358" height="56" rx="10" className={box} />
            <text x="17" y={y + 24} className={label}>{e.name}</text>
            <text x="17" y={y + 44} className={note}>{e.lines.join(" ")}</text>
            {i < 7 && <Arrow d={`M180 ${y + 58}V${y + 74}`} len={18} head={head} delay={i * 0.12} />}
          </g>
        );
      })}
    </>
  );
}

/** How PatchPilot's records relate, from the organization down to a rollout step. */
export function EntityMap() {
  return (
    <Diagram
      id="entity-map"
      title="How PatchPilot's records relate"
      desc="An organization owns apps. Each app runs on platforms with runtimes. Store releases are built with a runtime. Updates are signed bundles for one runtime. A deployment puts one update on a channel, in rollout steps."
      wide={{ viewBox: "0 0 960 284", draw: Wide }}
      narrow={{ viewBox: "0 0 360 604", draw: Narrow }}
      caption="Follow the arrows from your organization to a rollout step. An update binds to a runtime, not to one store build, so one update can reach every store build with that runtime."
      text={
        <ol>
          <li>Organization: owns apps, members, API tokens and the audit log.</li>
          <li>App: one product, found by its slug.</li>
          <li>Platforms and runtimes: android or ios, each build identified by a native fingerprint.</li>
          <li>Store release: one store build and the runtime it was built with.</li>
          <li>Update: a signed bundle for exactly one runtime.</li>
          <li>Deployment: one signed update on one target, up to a maximum rollout.</li>
          <li>Channel: where a build looks for updates, such as production or staging.</li>
          <li>Rollout steps: from 0.01 to 100 percent, each one signed.</li>
        </ol>
      }
    />
  );
}
