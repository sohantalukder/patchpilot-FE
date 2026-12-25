"use client";

import { Initial } from "@patchpilot/ui/initial";
import type { Me } from "@patchpilot/api/customer";
import { isUnauthenticated } from "@patchpilot/api/errors";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@patchpilot/ui/components/dropdown-menu";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, LogOut } from "lucide-react";

import { api } from "./api";
import { endSession } from "./session";

/** Account menu in the header: who is signed in, and sign-out. A failed sign-out keeps the console, because the session is still valid. */
export function AccountBar({ me }: { me: Me }) {
  const client = useQueryClient();
  const logout = useMutation({
    mutationFn: () => api.session.logout({}),
    onSuccess: () => endSession(client),
    onError: (error) => {
      if (isUnauthenticated(error)) endSession(client);
    },
  });
  const name = me.displayName || me.email || "your account";
  return (
    <div className="flex items-center gap-2">
      {logout.isError && !isUnauthenticated(logout.error) ? (
        <p role="alert" className="text-xs text-destructive">
          Sign-out failed. Try again.
        </p>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Account menu"
          className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg px-1.5 text-left hover:bg-accent data-[state=open]:bg-accent md:pr-2.5"
        >
          <Initial name={name} shape="circle" className="size-7 text-xs" />
          <span aria-hidden className="hidden max-w-48 min-w-0 leading-tight md:grid">
            <span className="truncate text-sm font-medium">{name}</span>
            {me.displayName && me.email ? <span className="truncate text-xs text-muted-foreground">{me.email}</span> : null}
          </span>
          <ChevronDown aria-hidden className="hidden size-4 text-muted-foreground md:block" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="grid font-normal leading-tight">
            <span className="sr-only">Signed in as </span>
            <span className="truncate text-sm font-medium">{name}</span>
            {me.displayName && me.email ? <span className="truncate text-xs text-muted-foreground">{me.email}</span> : null}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={logout.isPending} onSelect={() => logout.mutate()}>
            <LogOut aria-hidden className="size-4" />
            {logout.isPending ? "Signing out…" : "Sign out"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
