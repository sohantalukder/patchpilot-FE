import { SignInProblem } from "@patchpilot/ui/sign-in-problem";

import { signInHref, switchAccountHref } from "../../sign-in-card";

/** Where a failed sign-in lands (the API redirects here with a reason). */
export default async function Page({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  return <SignInProblem reason={reason} signInHref={signInHref("/")} other={{ href: switchAccountHref("/"), label: "Use a different account" }} />;
}
