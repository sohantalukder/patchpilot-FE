import { BrainCircuit, Check, Minus, Play, Store } from "lucide-react";

import { capabilities, platforms } from "./platform-data";

const link = "font-medium text-brand-text underline decoration-brand-text/40 underline-offset-4 hover:decoration-brand-text";
const sticky = "sticky left-0 z-10 bg-card shadow-[1px_0_0_var(--color-border)]";

const services = [
  { Icon: Play, name: "Google Play", text: "Staged rollouts, production approvals and status sync." },
  { Icon: Store, name: "App Store Connect", text: "Phased releases, production approvals and status sync." },
  { Icon: BrainCircuit, name: "AI agents over MCP", text: "Read status and draft deployments. People still sign and approve." },
];

/**
 * What PatchPilot sends to each platform, as a table: one row per framework with its scope and docs, one column per
 * capability. The store and agent connections sit under it. The table scrolls sideways on phones with the platform
 * column pinned.
 */
export function PlatformCoverage() {
  return (
    <div className="mt-10">
      <div
        role="region"
        aria-label="What PatchPilot sends to each platform"
        tabIndex={0}
        className="relative overflow-x-auto rounded-xl border bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
          <caption className="sr-only">What PatchPilot sends to each platform</caption>
          <colgroup>
            <col className="w-[40%]" />
            {capabilities.map((c) => (
              <col key={c.key} className="w-[12%]" />
            ))}
          </colgroup>
          <thead>
            <tr className="border-b bg-muted text-muted-foreground">
              <th scope="col" className="sticky left-0 z-10 bg-muted px-5 py-3 font-medium shadow-[1px_0_0_var(--color-border)]">
                Platform
              </th>
              {capabilities.map((c) => (
                <th key={c.key} scope="col" className="px-2 py-3 text-center font-medium whitespace-nowrap">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {platforms.map((p) => (
              <tr key={p.id}>
                <th scope="row" className={`${sticky} min-w-64 px-5 py-4 align-top font-normal`}>
                  <span className="flex items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg border bg-background">
                      <p.Mark aria-hidden className="size-4 text-muted-foreground" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-foreground">{p.name}</span>
                      <span className="mt-1 block max-w-[38ch] leading-5 text-pretty text-muted-foreground">{p.scope}</span>
                      <a href={p.docs.href} className={`mt-2 inline-block ${link}`}>
                        {p.docs.label}
                      </a>
                    </span>
                  </span>
                </th>
                {capabilities.map((c) =>
                  p.gets.includes(c.key) ? (
                    <td key={c.key} className="px-2 py-4 text-center align-top">
                      <Check aria-hidden className="mx-auto mt-0.5 size-4 text-success" strokeWidth={2.5} />
                      <span className="sr-only">Included</span>
                    </td>
                  ) : (
                    <td key={c.key} className="px-2 py-4 text-center align-top">
                      <Minus aria-hidden className="mx-auto mt-0.5 size-4 text-muted-foreground/50" />
                      <span className="sr-only">Not included</span>
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="mt-6 grid gap-x-8 gap-y-5 text-sm sm:grid-cols-3">
        {services.map(({ Icon, name, text }) => (
          <li key={name} className="flex items-start gap-3">
            <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
            <span>
              <span className="font-semibold">{name}</span>
              <span className="mt-0.5 block leading-6 text-pretty text-muted-foreground">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
