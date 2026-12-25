"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@patchpilot/ui/components/dropdown-menu";
import { Menu } from "lucide-react";

import { consoleUrl } from "./console-url";

type Link = { href: string; label: string };

/** Phone menu: a shadcn dropdown, so picking a section closes it before the page scrolls. */
export function MobileMenu({ links }: { links: Link[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="ml-auto grid size-10 cursor-pointer place-items-center rounded-md border border-white/15 text-zinc-50 hover:bg-white/10 md:hidden">
        <Menu aria-hidden className="size-4" />
        <span className="sr-only">Menu</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {links.map((l) => (
          <DropdownMenuItem key={l.href} asChild className="h-10">
            <a href={l.href}>{l.label}</a>
          </DropdownMenuItem>
        ))}
        {consoleUrl ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="h-10">
              <a href={consoleUrl}>Open console</a>
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
