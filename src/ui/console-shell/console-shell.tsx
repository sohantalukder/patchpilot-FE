import type { ReactNode } from "react";

type Props = {
  /** Which console this is, e.g. "Customer console". */
  surface: string;
  /** Staff consoles get a persistent visual marker so they are never mistaken for the customer app. */
  tone: "customer" | "staff";
  children: ReactNode;
};

/** Page frame shared by the dashboards: skip link, header with the surface name, main region. */
export function ConsoleShell({ surface, tone, children }: Props) {
  const staff = tone === "staff";
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-card focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className={`border-b border-border bg-card ${staff ? "border-t-4 border-t-staff" : ""}`}>
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <p className="font-heading text-base font-semibold">
            PatchPilot <span className="font-normal text-muted-foreground">· {surface}</span>
          </p>
          {staff ? (
            <span className="rounded-full border border-staff px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-staff">Staff only</span>
          ) : null}
        </div>
      </header>
      <main id="main" className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {children}
      </main>
    </div>
  );
}
