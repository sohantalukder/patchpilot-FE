"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { LoadError } from "@patchpilot/ui/load-error";
import { OriginRefused } from "@patchpilot/ui/origin-refused";
import { AuthScreen } from "@patchpilot/ui/sign-in-card";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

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
    if (code === "unauthenticated") return <SignInCard returnTo={returnTo} />;
    if (code === "permission_denied") {
      return (
        <AuthScreen>
          <OriginRefused />
        </AuthScreen>
      );
    }
    return (
      <AuthScreen>
        <LoadError what="your account" onRetry={() => void me.refetch()} retrying={me.isFetching} />
      </AuthScreen>
    );
  }
  return <>{children}</>;
}
