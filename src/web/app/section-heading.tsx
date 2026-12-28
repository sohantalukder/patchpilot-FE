import type { ReactNode } from "react";

type Props = { id: string; eyebrow?: string; title: string; lead: ReactNode; center?: boolean };

/** A section's heading and lead paragraph, with an optional eyebrow (the compare pages use one). The heading labels the section via `${id}-heading`. */
export function SectionHeading({ id, eyebrow, title, lead, center = false }: Props) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {eyebrow ? <p className="mb-2 text-sm font-medium text-info">{eyebrow}</p> : null}
      <h2 id={`${id}-heading`} className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      <div className="mt-4 text-lg leading-8 text-pretty text-muted-foreground">{lead}</div>
    </div>
  );
}
