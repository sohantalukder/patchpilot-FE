"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { LoadError } from "@patchpilot/ui/load-error";
import { OriginRefused } from "@patchpilot/ui/origin-refused";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { AccountBar } from "./account-bar";
import { meQuery } from "./session";
import { SignInCard } from "./sign-in-card";

type Props = {
  /** Local path to come back to after sign-in; the API re-validates it. */
  returnTo: string;
  children: ReactNode;
};

/** Signed-in gate: the API's answer to GetMe decides between sign-in, an error, and the page. */
export function SessionGate({ returnTo, children }: Props) {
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
    if (code === "unauthenticated") return <SignInCard returnTo={returnTo} />;
    if (code === "permission_denied") return <OriginRefused />;
    return <LoadError what="your account" onRetry={() => void me.refetch()} retrying={me.isFetching} />;
  }
  return (
    <div className="space-y-8">
      <AccountBar me={me.data} />
      {children}
    </div>
  );
}
