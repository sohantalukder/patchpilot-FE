import { buttonVariants } from "@patchpilot/ui/components/button";
import { LogoMark } from "@patchpilot/ui/brand";

import { consoleUrl } from "./console-url";
import { MobileMenu } from "./mobile-menu";

const links = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#security", label: "Security" },
  { href: "#platforms", label: "Platforms" },
];

const light = "bg-white text-zinc-950 shadow-xs hover:bg-zinc-200";

function Actions() {
  return consoleUrl ? (
    <>
      <a href={consoleUrl} className={buttonVariants({ variant: "ghost", className: "text-zinc-200 hover:bg-white/10 hover:text-white" })}>
        Sign in
      </a>
      <a href={consoleUrl} className={buttonVariants({ className: light })}>
        Open console
      </a>
    </>
  ) : (
    <a href="#how-it-works" className={buttonVariants({ className: light })}>
      See how it works
    </a>
  );
}

/** Sticky dark top bar over the dark hero: logo, in-page section links, and the console entry when one is configured. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-zinc-950/90 text-zinc-50 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4 sm:px-6">
        <a href="#top" className="inline-flex items-center gap-2 rounded-md" aria-label="PatchPilot, back to top">
          <LogoMark className="size-7" />
          <span className="text-[15px] font-semibold tracking-tight">PatchPilot</span>
        </a>
        <nav aria-label="Sections" className="hidden md:block">
          <ul className="flex gap-1 text-sm">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="inline-flex h-9 items-center rounded-md px-3 text-zinc-400 transition-colors duration-150 hover:text-white">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto hidden items-center gap-2 md:flex">
          <Actions />
        </div>
        <MobileMenu links={links} />
      </div>
    </header>
  );
}
