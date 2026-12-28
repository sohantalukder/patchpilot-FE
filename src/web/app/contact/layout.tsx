import type { ReactNode } from "react";

import { SiteFooter } from "../site-footer";
import { SiteHeader } from "../site-header";
import { SkipLink } from "../skip-link";

/** The marketing shell around the contact confirmation page: header, a 1152px main column and the footer. */
export default function ContactLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <SkipLink />
      <SiteHeader />
      <main id="main">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">{children}</div>
      </main>
      <SiteFooter cta={false} />
    </div>
  );
}
