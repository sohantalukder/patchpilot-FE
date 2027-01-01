import { buttonVariants } from "@patchpilot/ui/components/button";
import { ArrowRight, Check, Minus } from "lucide-react";
import Link from "next/link";

import { ArchitectureDiagram } from "../visuals/architecture-diagram";
import { DocPage } from "./doc-page";
import { DocSection } from "./doc-section";
import { docMetadata } from "./doc-metadata";
import { docGroups, docPages } from "./nav";
import { OverviewShowcase } from "./overview-showcase";

export const metadata = docMetadata("/docs", "How PatchPilot ships signed over-the-air updates to bare React Native apps on Android and iOS.");

const startHere = ["/docs/get-started", "/docs/quickstart", "/docs/rollouts"].map((href) => docPages.find((p) => p.href === href)!);

const pieces = [
  {
    name: "The CLI",
    body: "Links a project to an app, registers store builds, builds and uploads update bundles, and signs updates and rollout steps with keys that stay on your machine or in your CI.",
  },
  {
    name: "The console",
    body: "Where you create apps, invite members, make API tokens, approve production deployments and watch rollouts and health. It never holds a signing key.",
  },
  {
    name: "The React Native SDK",
    body: "Native code in your app. It checks for updates, verifies both signatures against the root in the store build, hashes every file and falls back when an update does not report health.",
  },
  {
    name: "The delivery API",
    body: "The service devices call. It answers with signed documents and short-lived download links. Only signed documents change what a device runs.",
  },
];

const supported = [
  "React Native 0.89.x on the New Architecture, with Hermes",
  "Android 7.0 (API 24) and later",
  "iOS 15.1 and later, tested on the simulator so far",
  "JavaScript and assets, signed with your content key",
  "Rollouts by channel and percentage, each step signed with your deployment key",
  "Signed config, flags, resources and UI screens for Flutter, Kotlin, Swift and Kotlin Multiplatform",
  "App monitoring for React Native, Flutter, Android and iOS: errors, crashes, logs, performance and replay",
];

const notSupported = [
  "Expo projects or the Expo update protocol",
  "Native code, native modules, permissions or React Native itself",
  "Getting around app store review or the stores' rules",
  "Apps built without the PatchPilot SDK",
  "Hiding update content: it is signed, so devices refuse altered files, but anyone with the app's IDs can download it",
];

function FactList({ items, yes }: { items: string[]; yes: boolean }) {
  const Icon = yes ? Check : Minus;
  return (
    <ul className="divide-y rounded-xl border bg-card text-sm">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 px-4 py-3 leading-6">
          <Icon aria-hidden className={`mt-1 size-4 shrink-0 ${yes ? "text-success" : "text-muted-foreground"}`} strokeWidth={2.5} />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Header() {
  return (
    <header>
      <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">PatchPilot documentation</h1>
      <p className="mt-4 max-w-[34em] text-lg leading-8 text-pretty text-muted-foreground">
        Ship signed over-the-air updates to bare React Native apps. You hold both keys, and every device checks both signatures before it
        runs an update.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/docs/quickstart" className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>
          Start the quickstart <ArrowRight aria-hidden className="size-4" />
        </Link>
        <Link href="/docs/get-started" className={buttonVariants({ size: "lg", variant: "outline", className: "h-11 px-5" })}>
          Create an account
        </Link>
      </div>
    </header>
  );
}

export default function DocsOverviewPage() {
  return (
    <DocPage href="/docs" header={<Header />}>
      <OverviewShowcase />

      <div className="mt-20">
        <DocSection id="start" title="Start here" plain>
          <ol className="grid gap-3 sm:grid-cols-3">
            {startHere.map((p, i) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className="group flex h-full flex-col rounded-xl border bg-card p-5 transition-colors duration-150 hover:border-foreground/25 hover:bg-muted/40"
                >
                  <span aria-hidden className="grid size-7 place-items-center rounded-full border font-mono text-xs font-semibold tabular-nums">
                    {i + 1}
                  </span>
                  <span className="mt-4 font-semibold">{p.title}</span>
                  <span className="mt-1.5 text-sm leading-6 text-pretty text-muted-foreground">{p.summary}</span>
                  <ArrowRight
                    aria-hidden
                    className="mt-auto size-4 translate-y-3 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                  />
                </Link>
              </li>
            ))}
          </ol>
        </DocSection>

        <DocSection id="how-it-fits" title="How the pieces fit">
          <ArchitectureDiagram />
          <dl className="mt-8! grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {pieces.map((p) => (
              <div key={p.name}>
                <dt className="font-semibold text-foreground">{p.name}</dt>
                <dd className="mt-1 text-sm leading-6 text-muted-foreground">{p.body}</dd>
              </div>
            ))}
          </dl>
          <h3>A release, in order</h3>
          <ol>
            <li>
              Before each store build, <code>patchpilot embed</code> registers the build&apos;s native runtime and writes its IDs, channel,
              delivery address and your trust root into the app.
            </li>
            <li>
              <code>patchpilot bundle</code> compiles Hermes bytecode and assets, and <code>patchpilot update create</code> uploads them and
              signs the manifest with your content key.
            </li>
            <li>
              <code>patchpilot deploy create</code> puts the update on a channel. Production waits for another member to approve it.
            </li>
            <li>
              Each rollout step, from a few percent to everyone, is signed with your deployment key by <code>patchpilot deploy step</code>.
            </li>
            <li>Devices check, verify both signatures, download, and switch on their next cold start.</li>
          </ol>
        </DocSection>

        <div className="mt-14 grid gap-x-8 lg:grid-cols-2 [&>section]:mt-0 max-lg:[&>section+section]:mt-14">
          <DocSection id="what-it-is" title="What it supports" plain>
            <FactList items={supported} yes />
          </DocSection>
          <DocSection id="limits" title="What it does not do" plain>
            <FactList items={notSupported} yes={false} />
          </DocSection>
        </div>

        <DocSection id="next" title="Browse the docs" plain>
          <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
            {docGroups.map((g) => (
              <nav key={g.title} aria-label={g.title}>
                <h3 className="text-sm font-semibold text-foreground">{g.title}</h3>
                <ul className="mt-3 space-y-1">
                  {g.pages
                    .filter((p) => p.href !== "/docs")
                    .map((p) => (
                      <li key={p.href}>
                        <Link href={p.href} className="group -mx-2 block rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-muted">
                          <span className="font-medium text-foreground group-hover:underline group-hover:underline-offset-4">{p.title}</span>
                          <span className="mt-0.5 block text-sm leading-6 text-pretty text-muted-foreground">{p.summary}</span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </nav>
            ))}
          </div>
        </DocSection>
      </div>
    </DocPage>
  );
}
