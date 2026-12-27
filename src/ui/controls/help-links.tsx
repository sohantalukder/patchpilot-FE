import { ArrowUpRight, BookOpen, MessagesSquare } from "lucide-react";

const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:3002").replace(/\/$/, "");

/**
 * Where help lives, set at build time. Docs are on the public site; until the Discord address is configured, its link
 * opens the public docs' support page. Customers ask for help with a ticket from the console's Support page.
 */
export const helpLinks = [
  { label: "Docs", short: "Docs", href: process.env.NEXT_PUBLIC_DOCS_URL ?? `${site}/docs`, icon: BookOpen },
  { label: "Discord", short: "Discord", href: process.env.NEXT_PUBLIC_DISCORD_URL ?? `${site}/docs/support#discord`, icon: MessagesSquare },
];

/** Docs and community, listed at the foot of every console's sidebar; each opens a new tab. */
export function HelpLinks() {
  return (
    <nav aria-label="Help">
      <ul className="space-y-0.5 px-1 pb-1">
        {helpLinks.map((l) => (
          <li key={l.label}>
            <a
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-sidebar-muted transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-2 focus-visible:outline-sidebar-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:[&>span]:sr-only group-data-[collapsible=icon]:[&>svg:not(:first-child)]:hidden"
            >
              <l.icon aria-hidden className="size-4" />
              <span>{l.label}</span>
              <ArrowUpRight aria-hidden className="ml-auto size-3 opacity-60" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
