import { buttonClass } from "./buttons";

/** Sign-in goes through the API's OIDC redirect flow, which re-validates returnTo as a local path. */
export function signInHref(returnTo: string) {
  return `/api/v1/auth/login?returnTo=${encodeURIComponent(returnTo)}`;
}

/** Shown when the API reports no valid session. */
export function SignInCard({ returnTo }: { returnTo: string }) {
  return (
    <section aria-labelledby="sign-in-heading" className="max-w-xl rounded-lg border border-border bg-card p-6 sm:p-8">
      <h1 id="sign-in-heading" className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
        Sign in to PatchPilot
      </h1>
      <p className="mt-2 leading-7 text-muted-foreground">
        Manage your organizations, apps and releases. You&apos;ll sign in with your PatchPilot account and come straight back here.
      </p>
      <a href={signInHref(returnTo)} className={`mt-6 ${buttonClass.primary}`}>
        Sign in
      </a>
    </section>
  );
}
