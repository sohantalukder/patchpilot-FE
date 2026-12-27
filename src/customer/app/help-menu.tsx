"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@patchpilot/ui/components/popover";
import { helpLinks } from "@patchpilot/ui/help-links";
import { ArrowUpRight, CircleHelp, LifeBuoy } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { routes } from "./routes";

import { StatusPanel } from "./status-panel";

/** Help in the sidebar: Docs, a support ticket (inside an organization) and Discord, then the Customer API's live status. */
export function HelpMenu() {
  const { orgId } = useParams<{ orgId?: string }>();
  return (
    <Popover>
      <PopoverTrigger className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-[13px] text-sidebar-foreground hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:[&>span]:sr-only">
        <CircleHelp aria-hidden className="size-4 text-sidebar-muted" />
        <span>Help</span>
        <span className="ml-auto text-[11px] text-sidebar-muted">{orgId ? "Docs · Support · Discord" : "Docs · Discord"}</span>
      </PopoverTrigger>
      <PopoverContent side="top" align="start" className="w-72 p-1.5">
        <ul aria-label="Help" className="space-y-0.5">
          {orgId ? (
            <li>
              <Link href={routes.support(orgId)} className="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm hover:bg-accent">
                <LifeBuoy aria-hidden className="size-4 text-muted-foreground" />
                Support tickets
              </Link>
            </li>
          ) : null}
          {helpLinks.map((l) => (
            <li key={l.label}>
              <a href={l.href} target="_blank" rel="noopener noreferrer" className="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm hover:bg-accent">
                <l.icon aria-hidden className="size-4 text-muted-foreground" />
                {l.label}
                <ArrowUpRight aria-hidden className="ml-auto size-3.5 text-muted-foreground" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-1.5 border-t p-2.5">
          <StatusPanel />
        </div>
      </PopoverContent>
    </Popover>
  );
}
