import { buttonVariants } from "@patchpilot/ui/components/button";
import { ArrowRight, CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { CapabilityChips } from "../visuals/capability-chips";
import type { Capability } from "../visuals/platform-data";

type Props = {
  title: string;
  intro: ReactNode;
  gets: Capability[];
  /** What PatchPilot does not do here, and which tool does. */
  gap: ReactNode;
  matrix: ReactNode;
  links: { label: string; href: string }[];
};

/**
 * One platform on /compare: what PatchPilot gives it, a coverage strip of capability chips, the honest gap, the
 * matrix against the tools people weigh for that platform, and links to the detail pages.
 */
export function PlatformPanel({ title, intro, gets, gap, matrix, links }: Props) {
  return (
    <div className="rounded-2xl border bg-card p-4 sm:p-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-10">
        <div className="min-w-0">
          <h3 className="text-2xl font-semibold tracking-tight text-balance">{title}</h3>
          <div className="mt-3 max-w-[65ch] leading-7 text-pretty text-muted-foreground">{intro}</div>
        </div>
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-background p-4">
            <p className="text-sm font-medium text-foreground">What PatchPilot sends here</p>
            <div className="mt-3">
              <CapabilityChips gets={gets} label={`What PatchPilot sends to ${title}`} />
            </div>
          </div>
          <div className="flex gap-3 rounded-xl border border-dashed p-4 text-sm leading-6">
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" strokeWidth={2.25} />
            <div>
              <p className="font-medium text-foreground">The gap</p>
              <div className="mt-1 text-pretty text-muted-foreground">{gap}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-8">{matrix}</div>
      <div className="mt-6 flex flex-wrap gap-3">
        {links.map((l, i) => (
          <a key={l.href} href={l.href} className={buttonVariants({ variant: i === 0 ? "default" : "outline" })}>
            {l.label}
            {i === 0 && <ArrowRight aria-hidden className="size-4" />}
          </a>
        ))}
      </div>
    </div>
  );
}
