import type { ReactNode } from "react";

import { Separator } from "../components/separator";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarProvider, SidebarTrigger } from "../components/sidebar";
import { cn } from "../lib/utils";

type Props = {
  /** Staff consoles get a persistent visual marker so they are never mistaken for the customer app. */
  tone: "customer" | "staff";
  /** False while signed out: no frame, so the sign-in screen owns the page. */
  chrome?: boolean;
  /** Top of the sidebar: brand or organization switcher. */
  sidebarHeader?: ReactNode;
  /** Sidebar body: navigation groups. */
  sidebar?: ReactNode;
  /** Bottom of the sidebar: API status, links. */
  sidebarFooter?: ReactNode;
  /** Top bar, left: where you are. */
  title?: ReactNode;
  /** Top bar, right: account menu. */
  end?: ReactNode;
  /** Section tabs under the top bar, as links styled with `tabClass`. */
  tabs?: ReactNode;
  children: ReactNode;
};

/** Underline tab look for in-page section links. */
export function tabClass(active: boolean) {
  return cn(
    "relative inline-flex h-11 shrink-0 items-center px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
    "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:transition-colors",
    active && "text-foreground after:bg-foreground",
  );
}

const skip =
  "sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-foreground focus:shadow-md";

/** App frame shared by the dashboards: skip link, sidebar navigation, sticky top bar, optional tabs, one main region. */
export function ConsoleShell({ tone, chrome = true, sidebarHeader, sidebar, sidebarFooter, title, end, tabs, children }: Props) {
  const staff = tone === "staff";
  if (!chrome) {
    return (
      <>
        <a href="#main" className={skip}>
          Skip to content
        </a>
        <main id="main" className="min-h-dvh">
          {children}
        </main>
      </>
    );
  }
  return (
    <SidebarProvider>
      <a href="#main" className={skip}>
        Skip to content
      </a>
      <Sidebar collapsible="icon" className={cn(staff && "border-t-2 border-t-staff")}>
        <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-2 py-0 group-data-[collapsible=icon]:px-1">{sidebarHeader}</SidebarHeader>
        <SidebarContent className="pt-2">
          <nav aria-label="Main" className="contents">
            {sidebar}
          </nav>
        </SidebarContent>
        {sidebarFooter ? <SidebarFooter className="border-t border-sidebar-border p-2">{sidebarFooter}</SidebarFooter> : null}
      </Sidebar>
      <SidebarInset className={cn("min-w-0", staff && "border-t-2 border-t-staff")}>
        <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur-md">
          <div className="flex h-14 items-center gap-2 px-4 sm:px-6">
            <SidebarTrigger className="-ml-1.5 size-9" />
            <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-5" />
            <div className="flex min-w-0 flex-1 items-center gap-2">{title}</div>
            {staff ? (
              <span className="shrink-0 rounded-md bg-staff px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white uppercase dark:text-black">
                Staff
              </span>
            ) : null}
            <div className="flex shrink-0 items-center gap-1">{end}</div>
          </div>
          {tabs ? (
            <nav aria-label="Sections" className="flex overflow-x-auto px-1 [scrollbar-width:none] sm:px-3">
              {tabs}
            </nav>
          ) : null}
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
