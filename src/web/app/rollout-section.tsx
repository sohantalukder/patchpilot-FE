import Link from "next/link";

import { SectionHeading } from "./section-heading";
import { RolloutSimulator } from "./visuals/rollout-simulator";

/** Home page: try a staged rollout and a bad update, to see what devices and guardrails do. */
export function RolloutSection() {
  return (
    <section id="rollouts" aria-labelledby="rollouts-heading" className="scroll-mt-20 border-t py-20 lg:py-28">
      <SectionHeading
        id="rollouts"
        title="Roll out in steps, and pause when devices roll back."
        lead="Move the slider to widen a rollout, then turn on a bad update. Devices that fail to start it go back to their last good bundle, and a guardrail you set pauses the rollout."
      />
      <div className="mt-12">
        <RolloutSimulator />
      </div>
      <p className="mt-6 text-sm text-pretty text-muted-foreground">
        How steps, approvals and guardrails work: <Link href="/docs/rollouts" className="underline underline-offset-4 hover:text-foreground">Rollouts and health</Link>.
      </p>
    </section>
  );
}
