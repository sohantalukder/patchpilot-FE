import { FileKey2, KeyRound } from "lucide-react";

import { SectionHeading } from "./section-heading";
import { TwoKeyDiagram } from "./two-key-diagram";

const keys = [
  {
    icon: FileKey2,
    name: "Content key",
    body: "Signs the bundle and its assets. A device will not install an update without this signature.",
  },
  {
    icon: KeyRound,
    name: "Deployment key",
    body: "Signs each rollout step. No step reaches devices until it carries this signature.",
  },
];

/** The two independent authorization layers, then the diagram of how they travel. */
export function SecurityModel() {
  return (
    <section id="security" aria-labelledby="security-heading" className="scroll-mt-20 border-t py-20 lg:py-28">
      <SectionHeading
        id="security"
        eyebrow="Security model"
        title="Two keys. Both stay with you."
        lead="Two independent authorization layers. Access to PatchPilot alone cannot ship an update; it also takes your keys."
      />
      <div className="mt-12 grid gap-4 md:grid-cols-2">
        {keys.map((k) => (
          <div key={k.name} className="rounded-xl border bg-card p-6 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-lg bg-info-soft text-info">
                <k.icon aria-hidden className="size-5" />
              </span>
              <h3 className="font-semibold">{k.name}</h3>
            </div>
            <p className="mt-4 leading-7 text-muted-foreground">{k.body}</p>
            <p className="mt-4 text-sm font-medium">Kept on the machine that signs, never in the console or CI logs.</p>
          </div>
        ))}
      </div>
      <div className="mt-4">
        <TwoKeyDiagram />
      </div>
      <p className="mt-6 max-w-2xl text-sm leading-6 text-muted-foreground">
        Built from standard primitives: ECDSA P-256 signatures over SHA-256, DSSE envelopes and roles in the style of The Update Framework.
      </p>
    </section>
  );
}
