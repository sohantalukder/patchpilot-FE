import { Check, HelpCircle, Minus, X } from "lucide-react";

import type { Level } from "../compare/competitors";

/** The word, icon and icon colour for each level. The word always shows, so colour is never the only cue. */
export const levels = {
  yes: { word: "Yes", Icon: Check, tone: "text-success", meaning: "The vendor documents it." },
  partial: { word: "Partial", Icon: Minus, tone: "text-warning", meaning: "Only on some plans or in a limited form." },
  no: { word: "No", Icon: X, tone: "text-neutral", meaning: "Documented as missing or not possible." },
  unknown: { word: "Not documented", Icon: HelpCircle, tone: "text-neutral", meaning: "The vendor's docs say nothing about it." },
} as const;

/** A level as an icon and its word. */
export function LevelMark({ level }: { level: Level }) {
  const { word, Icon, tone } = levels[level];
  return (
    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
      <Icon aria-hidden className={`size-4 shrink-0 ${tone}`} strokeWidth={2.5} />
      {word}
    </span>
  );
}

/** What each level means, shown once above a matrix or scorecard. */
export function LevelLegend() {
  return (
    <ul aria-label="Legend" className="flex list-none! flex-wrap gap-x-6 gap-y-2 pl-0! text-sm leading-6 text-muted-foreground [&>li]:mt-0!">
      {(Object.keys(levels) as Level[]).map((l) => (
        <li key={l}>
          <LevelMark level={l} />: {levels[l].meaning}
        </li>
      ))}
    </ul>
  );
}
