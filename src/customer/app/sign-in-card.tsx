import { SignInCard as Card } from "@patchpilot/ui/sign-in-card";

import { StatusPanel } from "./status-panel";

/** Sign-in goes through the API's OIDC redirect flow, which re-validates returnTo as a local path. reauth forces a fresh sign-in (step-up). */
export function signInHref(returnTo: string, reauth = false) {
  return `/api/v1/auth/login?returnTo=${encodeURIComponent(returnTo)}${reauth ? "&reauth=true" : ""}`;
}

/** Sign-in that turns on two-factor authentication at the IdP; it is also a fresh sign-in (step-up). */
export function twoFactorSetupHref(returnTo: string) {
  return `/api/v1/auth/login?returnTo=${encodeURIComponent(returnTo)}&twoFactorSetup=true`;
}

/** Shown when the API reports no valid customer session; the live API status sits under the card. */
export function SignInCard({ returnTo }: { returnTo: string }) {
  return (
    <Card href={signInHref(returnTo)} below={<StatusPanel />}>
      Manage your organizations, apps and releases.
    </Card>
  );
}
