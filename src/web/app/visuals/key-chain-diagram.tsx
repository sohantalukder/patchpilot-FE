import { Arrow, Diagram, box, chip, chipText, label, note, tag } from "./diagram";

function Wide(head: string) {
  return (
    <>
      <rect x="1" y="40" width="220" height="150" rx="10" className={box} />
      <text x="17" y="72" className={label}>Root v1</text>
      <text x="17" y="96" className={note}>embedded in your</text>
      <text x="17" y="114" className={note}>store build</text>
      <rect x="17" y="136" width="110" height="30" rx="4" className={chip} />
      <text x="29" y="156" className={chipText}>root keys</text>

      <text x="263" y="90" textAnchor="middle" className={tag}>threshold</text>
      <text x="263" y="107" textAnchor="middle" className={tag}>signed</text>
      <Arrow d="M224 115H300" len={80} head={head} />

      <rect x="305" y="40" width="220" height="150" rx="10" className={box} />
      <text x="321" y="72" className={label}>Root v2</text>
      <text x="321" y="96" className={note}>signed by a threshold of</text>
      <text x="321" y="114" className={note}>v1&apos;s root keys and its own</text>

      <text x="534" y="107" className={tag}>delegates</text>
      <Arrow d="M528 115H610V56H696" len={240} head={head} delay={0.35} />
      <Arrow d="M528 115H610V205H696" len={260} head={head} delay={0.35} />

      <rect x="700" y="1" width="259" height="110" rx="10" className={box} />
      <text x="717" y="32" className={label}>Content key</text>
      <text x="717" y="56" className={note}>signs updates: every file,</text>
      <text x="717" y="76" className={note}>by path, size and SHA-256</text>

      <rect x="700" y="150" width="259" height="110" rx="10" className={box} />
      <text x="717" y="181" className={label}>Deployment key</text>
      <text x="717" y="205" className={note}>signs rollout steps, only for</text>
      <text x="717" y="225" className={note}>the channels the root lists</text>

      <text x="1" y="232" className={note}>Devices get a new root at their next update check.</text>
      <text x="1" y="252" className={note}>You need a new store build only if a threshold</text>
      <text x="1" y="272" className={note}>of root keys is lost.</text>
    </>
  );
}

function Narrow(head: string) {
  return (
    <>
      <rect x="1" y="1" width="358" height="110" rx="10" className={box} />
      <text x="17" y="30" className={label}>Root v1</text>
      <text x="17" y="52" className={note}>embedded in your store build</text>
      <rect x="17" y="66" width="100" height="28" rx="4" className={chip} />
      <text x="27" y="85" className={chipText}>root keys</text>

      <Arrow d="M180 115V165" len={54} head={head} />
      <text x="192" y="145" className={tag}>signed by a threshold</text>

      <rect x="1" y="170" width="358" height="100" rx="10" className={box} />
      <text x="17" y="199" className={label}>Root v2</text>
      <text x="17" y="221" className={note}>signed by a threshold of v1&apos;s</text>
      <text x="17" y="239" className={note}>root keys and its own</text>

      <text x="172" y="292" textAnchor="end" className={tag}>delegates</text>
      <Arrow d="M180 274V300H87V326" len={150} head={head} delay={0.35} />
      <Arrow d="M180 274V300H273V326" len={150} head={head} delay={0.35} />

      <rect x="1" y="330" width="172" height="120" rx="10" className={box} />
      <text x="13" y="358" className={label}>Content key</text>
      <text x="13" y="380" className={note}>signs updates, every</text>
      <text x="13" y="398" className={note}>file by SHA-256</text>

      <rect x="187" y="330" width="172" height="120" rx="10" className={box} />
      <text x="199" y="358" className={label}>Deployment key</text>
      <text x="199" y="380" className={note}>signs rollout steps</text>
      <text x="199" y="398" className={note}>for its channels</text>

      <text x="1" y="482" className={note}>Devices get a new root at their next update check.</text>
      <text x="1" y="500" className={note}>You need a new store build only if a threshold of</text>
      <text x="1" y="518" className={note}>root keys is lost.</text>
    </>
  );
}

/** The chain of trust roots and the two keys a root delegates to. */
export function KeyChainDiagram() {
  return (
    <Diagram
      id="key-chain"
      title="The chain of trust roots"
      desc="Root version 1 is embedded in your store build. Root version 2 is signed by a threshold of version 1's root keys and its own. A root delegates to a content key, which signs updates, and a deployment key, which signs rollout steps for the channels the root lists."
      wide={{ viewBox: "0 0 960 280", draw: Wide }}
      narrow={{ viewBox: "0 0 360 524", draw: Narrow }}
      caption="Your store build carries root v1. Each later root must be signed by a threshold of the previous root keys, so devices can follow the chain without a new store build."
      text={
        <ol>
          <li>Root v1 is embedded in your store build and lists your root keys.</li>
          <li>Root v2 is signed by a threshold of v1&apos;s root keys and of its own.</li>
          <li>
            The root delegates to two keys: the content key signs updates, and the deployment key signs rollout steps for the channels the
            root lists.
          </li>
          <li>Devices get a new root at their next update check. You need a new store build only if a threshold of root keys is lost.</li>
        </ol>
      }
    />
  );
}
