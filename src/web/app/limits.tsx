import { X } from "lucide-react";

import { SectionHeading } from "./section-heading";

const limits = [
  { q: "Can it get around app store review?", a: "No. It does not get around app store review or the stores' rules on downloaded code." },
  { q: "Can it change native code?", a: "No. Native code, native modules and permissions ship through the stores, never over the air." },
  { q: "Does it work with any app?", a: "Only apps built with the PatchPilot SDK can receive updates." },
  { q: "Does it support Expo?", a: "No. PatchPilot has no Expo dependency and does not speak the Expo protocol." },
];

/** What PatchPilot will not do, stated as plainly as what it does. */
export function Limits() {
  return (
    <section id="limits" aria-labelledby="limits-heading" className="scroll-mt-20 border-t py-20 lg:py-28">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <SectionHeading id="limits" title="What PatchPilot will not do." lead="Over-the-air updates have limits. These are the ones that apply here." />
        <dl className="divide-y rounded-xl border bg-card shadow-xs">
          {limits.map((l) => (
            <div key={l.q} className="flex gap-4 p-5 sm:p-6">
              <X aria-hidden className="mt-1 size-4 shrink-0 text-destructive" />
              <div>
                <dt className="font-medium">{l.q}</dt>
                <dd className="mt-1 leading-7 text-muted-foreground text-pretty">{l.a}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
