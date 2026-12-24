"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { LoadError } from "@patchpilot/ui/load-error";
import { OriginRefused } from "@patchpilot/ui/origin-refused";
import { SignInCard } from "@patchpilot/ui/sign-in-card";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { AccountBar } from "./account-bar";
import { meQuery } from "./session";
import { staffSignInHref } from "./sign-in";

/** Staff signed-in gate: the staff API's answer to GetMe decides between sign-in, an error, and the console. */
export function SessionGate({ returnTo, children }: { returnTo: string; children: ReactNode }) {
  const me = useQuery(meQuery);
  if (me.isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        Checking your session…
      </p>
    );
  }
  if (me.isError) {
    const code = rpcCode(me.error);
    if (code === "unauthenticated") {
      return (
        <SignInCard href={staffSignInHref(returnTo)} title="Staff sign-in">
          For PatchPilot staff only. You&apos;ll sign in with your staff account and second factor.
        </SignInCard>
      );
    }
    if (code === "permission_denied") return <OriginRefused />;
    return <LoadError what="your staff account" onRetry={() => void me.refetch()} retrying={me.isFetching} />;
  }
  return (
    <div className="space-y-8">
      <AccountBar me={me.data} />
      {children}
    </div>
  );
}
