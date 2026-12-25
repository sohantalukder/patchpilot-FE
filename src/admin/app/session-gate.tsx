"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { LoadError } from "@patchpilot/ui/load-error";
import { OriginRefused } from "@patchpilot/ui/origin-refused";
import { AuthScreen, SignInCard } from "@patchpilot/ui/sign-in-card";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { meQuery } from "./session";
import { staffSignInHref } from "./sign-in";
import { StatusPanel } from "./status-panel";

/** Staff signed-in gate: the staff API's answer to GetMe decides between sign-in, an error, and the console. */
export function SessionGate({ returnTo, children }: { returnTo: string; children: ReactNode }) {
  const me = useQuery(meQuery);
  if (me.isPending) {
    return (
      <AuthScreen>
        <p role="status" className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-border border-t-foreground" />
          Checking your session…
        </p>
      </AuthScreen>
    );
  }
  if (me.isError) {
    const code = rpcCode(me.error);
    if (code === "unauthenticated") {
      return (
        <SignInCard
          href={staffSignInHref(returnTo)}
          title="Staff sign-in"
          badge={<span className="rounded-md bg-staff px-2 py-0.5 text-xs font-semibold text-white dark:text-black">Staff console</span>}
          below={<StatusPanel />}
        >
          Staff access only. Sign-in is logged, and you&apos;ll need your staff account and second factor.
        </SignInCard>
      );
    }
    if (code === "permission_denied") {
      return (
        <AuthScreen>
          <OriginRefused />
        </AuthScreen>
      );
    }
    return (
      <AuthScreen>
        <LoadError what="your staff account" onRetry={() => void me.refetch()} retrying={me.isFetching} />
      </AuthScreen>
    );
  }
  return <>{children}</>;
}
