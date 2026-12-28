import { Arrow, Diagram, box, label, note, tag } from "./diagram";

const steps = [
  { title: "Check", lines: ["asks the delivery API", "for an update"], one: "asks the delivery API for an update" },
  { title: "Verify", lines: ["both signatures,", "against your root"], one: "both signatures, against your root" },
  { title: "Download", lines: ["every file, then", "checks its SHA-256"], one: "every file, then checks its SHA-256" },
  { title: "Start", lines: ["on the next", "cold start"], one: "on the next cold start" },
  { title: "Health window", lines: ["markHealthy() opens", "a 5-second window"], one: "markHealthy() opens a 5-second window" },
];

/** Status shapes, so an outcome never depends on colour alone. */
const Healthy = ({ x, y }: { x: number; y: number }) => (
  <g className="pop" style={{ ["--d" as string]: "900ms" }}>
    <circle cx={x} cy={y} r="9" className="fill-success-soft stroke-success" />
    <path d={`M${x - 4} ${y}l3 3l5 -6`} className="fill-none stroke-success [stroke-width:2]" />
  </g>
);
const Back = ({ x, y }: { x: number; y: number }) => (
  <g>
    <circle cx={x} cy={y} r="9" className="fill-neutral-soft stroke-neutral" />
    <path d={`M${x + 4} ${y + 3}a4 4 0 1 0 -4 3M${x - 4} ${y - 1}l-2 4l4 1`} className="fill-none stroke-neutral [stroke-width:1.5]" />
  </g>
);
const Hold = ({ x, y }: { x: number; y: number }) => (
  <g>
    <circle cx={x} cy={y} r="9" className="fill-neutral-soft stroke-neutral" />
    <path d={`M${x - 2} ${y - 4}v8M${x + 2} ${y - 4}v8`} className="fill-none stroke-neutral [stroke-width:2]" />
  </g>
);

function Wide(head: string) {
  return (
    <>
      {steps.map((s, i) => {
        const x = 1 + i * 199;
        return (
          <g key={s.title}>
            <rect x={x} y="30" width={i === 4 ? 162 : 164} height="110" rx="10" className={box} />
            <text x={x + 14} y="56" className={tag}>{i + 1}</text>
            <text x={x + 14} y="80" className={label}>{s.title}</text>
            <text x={x + 14} y="104" className={note}>{s.lines[0]}</text>
            <text x={x + 14} y="122" className={note}>{s.lines[1]}</text>
            {i < 4 && <Arrow d={`M${x + 166} 85H${x + 195}`} len={32} head={head} delay={i * 0.2} />}
          </g>
        );
      })}

      <text x="91" y="176" className={tag}>503 or offline</text>
      <Arrow d="M83 144V196" len={54} head={head} delay={0.9} />
      <rect x="1" y="200" width="300" height="100" rx="10" className={box} />
      <Hold x={26} y={226} />
      <text x="44" y="231" className={label}>Keeps the current bundle</text>
      <text x="17" y="258" className={note}>runs what it has and checks again later</text>

      <text x="886" y="176" className={tag}>running</text>
      <Arrow d="M878 144V196" len={54} head={head} delay={0.9} />
      <rect x="797" y="200" width="162" height="100" rx="10" className={box} />
      <Healthy x={822} y={226} />
      <text x="840" y="231" className={label}>Healthy</text>
      <text x="813" y="258" className={note}>becomes the last</text>
      <text x="813" y="276" className={note}>known good update</text>

      <text x="660" y="164" className={tag}>not confirmed, twice</text>
      <Arrow d="M840 144V170H640V196" len={250} head={head} delay={0.9} />
      <rect x="520" y="200" width="240" height="100" rx="10" className={box} />
      <Back x={545} y={226} />
      <text x="563" y="231" className={label}>Quarantined</text>
      <text x="536" y="258" className={note}>deleted; back to the last good</text>
      <text x="536" y="276" className={note}>bundle or the store build</text>
    </>
  );
}

function Narrow(head: string) {
  return (
    <>
      {steps.map((s, i) => {
        const y = 1 + i * 88;
        return (
          <g key={s.title}>
            <rect x="1" y={y} width="358" height="64" rx="10" className={box} />
            <text x="17" y={y + 26} className={tag}>{i + 1}</text>
            <text x="36" y={y + 26} className={label}>{s.title}</text>
            <text x="36" y={y + 46} className={note}>{s.one}</text>
            {i < 4 && <Arrow d={`M180 ${y + 66}V${y + 85}`} len={22} head={head} delay={i * 0.2} />}
          </g>
        );
      })}

      <Arrow d="M180 421V436H87V456" len={130} head={head} delay={0.9} />
      <Arrow d="M180 436H273V456" len={110} head={head} delay={0.9} />
      <rect x="1" y="460" width="172" height="110" rx="10" className={box} />
      <Healthy x={24} y={486} />
      <text x="40" y="491" className={label}>Healthy</text>
      <text x="13" y="518" className={note}>still running: kept as</text>
      <text x="13" y="536" className={note}>last known good</text>

      <rect x="187" y="460" width="172" height="110" rx="10" className={box} />
      <Back x={210} y={486} />
      <text x="226" y="491" className={label}>Quarantined</text>
      <text x="199" y="518" className={note}>back to the last good</text>
      <text x="199" y="536" className={note}>bundle or store build</text>

      <rect x="1" y="600" width="358" height="80" rx="10" className={box} />
      <Hold x={24} y={626} />
      <text x="40" y="631" className={label}>No network or 503</text>
      <text x="13" y="658" className={note}>at any step: keeps running the current bundle</text>
    </>
  );
}

/** What the SDK does with an update, from the check to the health window, and the three ways it ends. */
export function DeviceLifecycle() {
  return (
    <Diagram
      id="device-lifecycle"
      title="What happens to an update on a device"
      desc="Five steps: check, verify both signatures, download, start on the next cold start, then the health window. If the app is still running when the window ends, the update is healthy and stays. If it starts twice without being confirmed healthy, it is quarantined and the app goes back to the last good bundle. With no network or a 503, the app keeps its current bundle."
      wide={{ viewBox: "0 0 960 304", draw: Wide }}
      narrow={{ viewBox: "0 0 360 684", draw: Narrow }}
      caption="An update starts only on the next cold start, and it stays only if your app calls markHealthy() and keeps running through the health window."
      text={
        <ol>
          <li>Check: the SDK asks the delivery API for an update.</li>
          <li>Verify: both signatures must check out against the root in your store build.</li>
          <li>Download: every file is downloaded and its size and SHA-256 checked.</li>
          <li>Start: the update starts on the next cold start, never while the app runs.</li>
          <li>Health window: markHealthy() opens a 5-second window.</li>
          <li>Healthy: still running at the end of the window, the update becomes the last known good one.</li>
          <li>Quarantined: an update that starts twice without being confirmed healthy is deleted, and the app goes back to the last good bundle.</li>
          <li>With no network, a 503 or any other error, the app keeps running what it has.</li>
        </ol>
      }
    />
  );
}
