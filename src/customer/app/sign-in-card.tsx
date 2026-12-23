import { SignInCard as Card } from "@patchpilot/ui/sign-in-card";

/** Sign-in goes through the API's OIDC redirect flow, which re-validates returnTo as a local path. */
export function signInHref(returnTo: string) {
  return `/api/v1/auth/login?returnTo=${encodeURIComponent(returnTo)}`;
}

/** Shown when the API reports no valid customer session. */
export function SignInCard({ returnTo }: { returnTo: string }) {
  return (
    <Card href={signInHref(returnTo)}>
      Manage your organizations, apps and releases. You&apos;ll sign in with your PatchPilot account and come straight back here.
    </Card>
  );
}
