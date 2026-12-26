import { SignInProblem } from "@patchpilot/ui/sign-in-problem";

import { staffSignInHref } from "../../sign-in";

/** Where a failed staff sign-in lands (the API redirects here with a reason). */
export default async function Page({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  return <SignInProblem reason={reason} signInHref={staffSignInHref("/")} />;
}
