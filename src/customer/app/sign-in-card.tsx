import { SignInCard as Card } from "@patchpilot/ui/sign-in-card";

import { SignInAside } from "./sign-in-aside";
import { StatusPanel } from "./status-panel";

/** Sign-in goes through the API's OIDC redirect flow, which re-validates returnTo as a local path. reauth forces a fresh sign-in (step-up). */
export function signInHref(returnTo: string, reauth = false) {
  return `/api/v1/auth/login?returnTo=${encodeURIComponent(returnTo)}${reauth ? "&reauth=true" : ""}`;
}

/** Sign-in that turns on two-factor authentication at the IdP; it is also a fresh sign-in (step-up). */
export function twoFactorSetupHref(returnTo: string) {
  return `/api/v1/auth/login?returnTo=${encodeURIComponent(returnTo)}&twoFactorSetup=true`;
}

/** Sign-in that opens the identity provider's own form to change the profile, email or password, then comes back. */
export function accountChangeHref(returnTo: string, account: "profile" | "email" | "password") {
  return `/api/v1/auth/login?returnTo=${encodeURIComponent(returnTo)}&account=${account}`;
}

/** Sign-in that shows the provider's login form even while it remembers someone (OIDC prompt=login), to switch account. */
export function switchAccountHref(returnTo: string) {
  return `/api/v1/auth/login?returnTo=${encodeURIComponent(returnTo)}&switchAccount=true`;
}

/** Opens the sign-in provider's registration form (OIDC prompt=create); the new account then signs in. */
export function signUpHref(returnTo: string) {
  return `/api/v1/auth/login?returnTo=${encodeURIComponent(returnTo)}&signup=true`;
}

/** Shown when the API reports no valid customer session: the brand panel, the form, and the live API status as a footer. */
export function SignInCard({ returnTo }: { returnTo: string }) {
  return (
    <Card
      href={signInHref(returnTo)}
      aside={<SignInAside />}
      below={<StatusPanel />}
      secondary={{ lead: "New to PatchPilot?", label: "Create an account", href: signUpHref(returnTo) }}
    >
      Deploy updates, step rollouts and approve your team&apos;s releases.
    </Card>
  );
}
