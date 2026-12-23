"use client";

import type { StaffMe } from "@patchpilot/api/admin";
import { isUnauthenticated } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "./api";
import { endSession } from "./session";

/** Who is signed in to the staff console, and sign-out. A failed sign-out keeps the console, because the session is still valid. */
export function AccountBar({ me }: { me: StaffMe }) {
  const client = useQueryClient();
  const logout = useMutation({
    mutationFn: () => api.session.logout({}),
    onSuccess: () => endSession(client),
    onError: (error) => {
      if (isUnauthenticated(error)) endSession(client);
    },
  });
  const name = me.displayName || me.email || "your staff account";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-6">
      <p className="min-w-0 text-sm text-muted-foreground">
        Signed in as <span className="font-medium text-foreground">{name}</span>
        {me.displayName && me.email ? <span className="break-all"> · {me.email}</span> : null}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {logout.isError && !isUnauthenticated(logout.error) ? (
          <p role="alert" className="text-sm text-destructive">
            Sign-out failed. Try again.
          </p>
        ) : null}
        <button type="button" onClick={() => logout.mutate()} disabled={logout.isPending} className={buttonClass.secondary}>
          {logout.isPending ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </div>
  );
}
