import { Logo } from "@patchpilot/ui/brand";
import { buttonVariants } from "@patchpilot/ui/components/button";
import Link from "next/link";

const columns = [
  {
    title: "Product",
    links: [
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#platforms", label: "Platforms" },
      { href: "/#limits", label: "Limits" },
    ],
  },
  {
    title: "Docs",
    links: [
      { href: "/docs", label: "Overview" },
      { href: "/docs/quickstart", label: "Quickstart" },
      { href: "/docs/billing", label: "Plans and billing" },
      { href: "/docs/support", label: "Support" },
    ],
  },
  {
    title: "Trust",
    links: [
      { href: "/#security", label: "Security model" },
      { href: "/docs/signing", label: "Signing and keys" },
      { href: "/docs/security", label: "Report a vulnerability" },
      { href: "#top", label: "Back to top" },
    ],
  },
];

function ClosingCta() {
  return (
    <div className="mx-auto mb-20 max-w-6xl px-4 sm:px-6">
      <div className="reveal relative isolate overflow-hidden rounded-3xl bg-zinc-950 px-6 py-16 text-center text-zinc-50 ring-1 ring-white/10 sm:px-12 sm:py-24">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_60%_70%_at_50%_100%,#000_40%,transparent_100%)]"
        />
        <div aria-hidden className="absolute bottom-[-12rem] left-1/2 -z-10 h-[24rem] w-[48rem] max-w-[200vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(242_84_27/0.3),rgb(242_84_27/0.08)_60%,transparent)]" />
        <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-5xl">Ship fixes without handing over your keys.</h2>
        <p className="mx-auto mt-5 max-w-xl text-lg text-zinc-300">PatchPilot is being built now and is not available yet. The security model is settled; read it first.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/#security" className={buttonVariants({ size: "lg", className: "h-11 bg-white px-6 text-zinc-950 hover:bg-zinc-200" })}>
            Read the security model
          </Link>
          <Link href="/docs" className={buttonVariants({ size: "lg", variant: "outline", className: "h-11 border-white/20 bg-transparent px-6 text-zinc-50 hover:bg-white/10 hover:text-white dark:bg-transparent" })}>
            Read the docs
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Closing call to action (left out with `cta={false}`), then the footer with site links and the product's status. */
export function SiteFooter({ cta = true }: { cta?: boolean }) {
  return (
    <footer>
      {cta ? <ClosingCta /> : null}
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-10 border-t px-4 py-12 sm:grid-cols-3 sm:px-6 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <div className="col-span-2 sm:col-span-3 lg:col-span-1">
          <Logo />
          <p className="mt-3 max-w-xs text-sm leading-6 text-muted-foreground">Signed over-the-air updates for bare React Native apps.</p>
          <p className="mt-4 inline-flex items-center gap-2 text-xs text-muted-foreground">
            <span aria-hidden className="size-1.5 rounded-full bg-warning" />
            In development
          </p>
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="text-sm font-medium">{c.title}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {c.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="inline-flex min-h-6 items-center text-muted-foreground hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
