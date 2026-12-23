"use client";

import { isUnauthenticated } from "@patchpilot/api/errors";
import { useQuery } from "@tanstack/react-query";

import { AccountBar } from "./account-bar";
import { api } from "./api";
import { LoadError } from "./load-error";
import { OrganizationList } from "./organization-list";
import { meKey } from "./session";
import { SignInCard } from "./sign-in-card";

/** Signed-in gate: the API's answer to GetMe decides between sign-in, an error, and the console. */
export function Home() {
  const me = useQuery({
    queryKey: meKey,
    queryFn: () => api.session.getMe({}),
    retry: (count, error) => !isUnauthenticated(error) && count < 1,
  });

  if (me.isPending) {
    return (
      <p role="status" className="text-muted-foreground">
        Checking your session…
      </p>
    );
  }
  if (me.isError) {
    return isUnauthenticated(me.error) ? (
      <SignInCard />
    ) : (
      <LoadError what="your account" onRetry={() => void me.refetch()} retrying={me.isFetching} />
    );
  }
  return (
    <div className="space-y-8">
      <AccountBar me={me.data} />
      <OrganizationList />
    </div>
  );
}
