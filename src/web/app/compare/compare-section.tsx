import type { ReactNode } from "react";

import { SectionHeading } from "../section-heading";

type Props = { id: string; eyebrow: string; title: string; lead: ReactNode; children: ReactNode };

/** A compare page section: the site's section heading over its content, ruled off from the section above. */
export function CompareSection({ id, eyebrow, title, lead, children }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="mt-20 scroll-mt-20 border-t pt-16">
      <SectionHeading id={id} eyebrow={eyebrow} title={title} lead={lead} />
      <div className="mt-8">{children}</div>
    </section>
  );
}
