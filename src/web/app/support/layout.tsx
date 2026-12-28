import type { ReactNode } from "react";

import { SiteFooter } from "../site-footer";
import { SiteHeader } from "../site-header";
import { SkipLink } from "../skip-link";

/** The marketing shell around the support page. The page sets its own columns, so its hero band can run full width. */
export default function SupportLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <SkipLink />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter cta={false} />
    </div>
  );
}
