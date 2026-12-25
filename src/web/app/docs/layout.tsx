import type { ReactNode } from "react";

import { SiteFooter } from "../site-footer";
import { SiteHeader } from "../site-header";
import { SkipLink } from "../skip-link";
import { DocsMobileNav } from "./docs-mobile-nav";
import { DocsSidebar } from "./docs-sidebar";

/** Docs shell: site header, the page list beside the content on wide screens (a disclosure above it on phones), site footer. */
export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div id="top" className="min-h-dvh bg-background">
      <SkipLink />
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
        <aside className="hidden lg:block">
          <div className="sticky top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto py-12">
            <DocsSidebar />
          </div>
        </aside>
        <div className="min-w-0 pb-20 pt-8 lg:pt-12">
          <div className="lg:hidden">
            <DocsMobileNav />
          </div>
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
        </div>
      </div>
      <SiteFooter cta={false} />
    </div>
  );
}
