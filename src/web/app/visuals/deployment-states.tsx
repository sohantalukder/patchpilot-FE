import { Arrow, Diagram, note, tag, zone } from "./diagram";

const tones = {
  warning: "fill-warning-soft stroke-warning",
  info: "fill-info-soft stroke-info",
  success: "fill-success-soft stroke-success",
  neutral: "fill-neutral-soft stroke-neutral",
};

function State({ x, y, w, name, tone }: { x: number; y: number; w: number; name: string; tone: keyof typeof tones }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={48} rx={8} className={tones[tone]} strokeWidth={1.5} />
      <text x={x + 14} y={y + 29} className="fill-foreground font-mono text-[length:calc(var(--dg,1)*13px)] font-medium">
        {name}
      </text>
    </g>
  );
}

const desc =
  "A deployment to a protected channel starts awaiting approval, then is approved or rejected. On an unprotected channel it starts approved. Its first signed step makes it active. Active and paused switch back and forth. Staff can hold either during an incident. From active or paused it ends withdrawn, by a signed withdraw step, or superseded, when a newer deployment publishes its first step.";

const wide = {
  viewBox: "0 0 960 340",
  draw: (head: string) => (
    <>
      <Arrow d="M115 6V56" len={50} head={head} />
      <text x={125} y={26} className={tag}>start: protected channel</text>
      <Arrow d="M360 6V56" len={50} head={head} delay={0.1} />
      <text x={370} y={26} className={tag}>start: unprotected channel</text>

      <rect x={500} y={40} width={440} height={128} rx={12} className={zone} />
      <text x={516} y={143} className={note}>held by staff during an incident:</text>
      <text x={516} y={160} className={note}>acts as paused, resume blocked</text>

      <State x={20} y={60} w={190} name="awaiting_approval" tone="warning" />
      <State x={290} y={60} w={140} name="approved" tone="info" />
      <State x={520} y={60} w={130} name="active" tone="success" />
      <State x={780} y={60} w={140} name="paused" tone="warning" />
      <State x={20} y={250} w={190} name="rejected" tone="neutral" />
      <State x={520} y={250} w={150} name="withdrawn" tone="neutral" />
      <State x={780} y={250} w={150} name="superseded" tone="neutral" />

      <Arrow d="M214 84H286" len={72} head={head} delay={0.2} />
      <text x={222} y={76} className={tag}>approve</text>
      <Arrow d="M115 112V246" len={134} head={head} delay={0.2} />
      <text x={125} y={184} className={tag}>reject</text>
      <Arrow d="M434 84H516" len={82} head={head} delay={0.35} />
      <text x={448} y={76} className={tag}>step</text>
      <Arrow d="M654 76H776" len={122} head={head} delay={0.5} />
      <text x={672} y={68} className={tag}>pause, guardrail</text>
      <Arrow d="M776 96H654" len={122} head={head} delay={0.6} />
      <text x={672} y={116} className={tag}>resume</text>
      <Arrow d="M585 170V246" len={76} head={head} delay={0.7} />
      <text x={595} y={204} className={tag}>signed withdraw</text>
      <Arrow d="M850 170V246" len={76} head={head} delay={0.8} />
      <text x={840} y={196} textAnchor="end" className={tag}>newer</text>
      <text x={840} y={213} textAnchor="end" className={tag}>deployment</text>
    </>
  ),
};

const narrow = {
  viewBox: "0 0 360 530",
  draw: (head: string) => (
    <>
      <Arrow d="M110 4V36" len={32} head={head} />
      <text x={120} y={18} className={tag}>start: protected channel</text>
      <State x={10} y={40} w={200} name="awaiting_approval" tone="warning" />
      <State x={240} y={40} w={110} name="rejected" tone="neutral" />
      <Arrow d="M214 64H236" len={22} head={head} delay={0.1} />
      <text x={242} y={106} className={tag}>reject</text>

      <Arrow d="M110 92V146" len={54} head={head} delay={0.2} />
      <text x={120} y={124} className={tag}>approve</text>
      <State x={10} y={150} w={200} name="approved" tone="info" />
      <Arrow d="M300 174H214" len={86} head={head} delay={0.2} />
      <text x={222} y={164} className={tag}>start: unprotected</text>

      <Arrow d="M110 202V272" len={70} head={head} delay={0.35} />
      <text x={120} y={240} className={tag}>signed step</text>

      <rect x={4} y={258} width={352} height={150} rx={12} className={zone} />
      <State x={14} y={276} w={150} name="active" tone="success" />
      <State x={196} y={276} w={150} name="paused" tone="warning" />
      <Arrow d="M166 292H192" len={26} head={head} delay={0.5} />
      <Arrow d="M194 310H168" len={26} head={head} delay={0.6} />
      <text x={180} y={348} textAnchor="middle" className={tag}>pause, guardrail / resume</text>
      <text x={16} y={392} className={note}>held by staff: acts as paused, resume blocked</text>

      <Arrow d="M90 412V466" len={54} head={head} delay={0.7} />
      <text x={100} y={444} className={tag}>withdraw</text>
      <Arrow d="M270 412V466" len={54} head={head} delay={0.8} />
      <text x={262} y={436} textAnchor="end" className={tag}>newer</text>
      <text x={262} y={453} textAnchor="end" className={tag}>deployment</text>
      <State x={14} y={470} w={150} name="withdrawn" tone="neutral" />
      <State x={196} y={470} w={150} name="superseded" tone="neutral" />
    </>
  ),
};

/** The deployment states and what moves a deployment between them, with staff holds drawn as an overlay. */
export function DeploymentStates() {
  return (
    <Diagram
      id="deployment-states"
      title="Deployment states"
      desc={desc}
      wide={wide}
      narrow={narrow}
      caption="Deployment states and what moves a deployment between them. Each box names its state; the dashed box marks where a staff hold can apply."
      text={
        <ul>
          <li>
            A deployment to a protected channel starts as <code>awaiting_approval</code>. An approver either approves it (<code>approved</code>) or
            rejects it (<code>rejected</code>).
          </li>
          <li>
            On an unprotected channel it starts as <code>approved</code>.
          </li>
          <li>
            Its first published signed step makes it <code>active</code>.
          </li>
          <li>
            Pause makes it <code>paused</code> and resume makes it <code>active</code> again. A guardrail can also pause it.
          </li>
          <li>
            A signed withdraw step makes it <code>withdrawn</code> and sends every installation of the target back to its store bundle. It
            needs no approval.
          </li>
          <li>
            When a newer deployment publishes its first step on the same target, this one becomes <code>superseded</code>.
          </li>
          <li>
            During an incident, PatchPilot staff can hold a deployment. It acts as paused and you can&apos;t resume it, but you can still
            withdraw it. When the hold is released it stays paused until you resume it.
          </li>
        </ul>
      }
    />
  );
}
