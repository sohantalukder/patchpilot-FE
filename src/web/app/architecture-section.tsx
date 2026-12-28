import Link from "next/link";

import { SectionHeading } from "./section-heading";
import { ArchitectureDiagram } from "./visuals/architecture-diagram";

/** Home page: the whole system on one picture, with the trust boundaries drawn in. */
export function ArchitectureSection() {
  return (
    <section id="architecture" aria-labelledby="architecture-heading" className="scroll-mt-20 border-t py-20 lg:py-28">
      <SectionHeading
        id="architecture"
        eyebrow="How the pieces fit"
        title="Your keys sign. PatchPilot delivers. Devices check."
        lead="Signing happens on your machine. PatchPilot stores and serves what you signed, and every device checks the signatures before it runs anything."
      />
      <div className="mt-12">
        <ArchitectureDiagram />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        More in <Link href="/docs#how-it-fits" className="underline underline-offset-4 hover:text-foreground">the overview</Link> and{" "}
        <Link href="/docs/signing" className="underline underline-offset-4 hover:text-foreground">Signing and keys</Link>.
      </p>
    </section>
  );
}
