import { AlertCircle, ArrowRight } from "lucide-react";

import { buttonClass } from "./buttons";
import { AuthScreen } from "./sign-in-card";

/** What each reason the API sends means, in words, and what to do. Unknown reasons read as "expired". */
const reasons: Record<string, { title: string; body: string }> = {
  expired: {
    title: "That sign-in didn't finish.",
    body: "It was started in another tab or window, used already, or took too long. Start again from here.",
  },
  cancelled: { title: "Sign-in was cancelled.", body: "Nothing changed. Sign in again whenever you're ready." },
  unavailable: { title: "Sign-in is down for a moment.", body: "We couldn't reach the sign-in service. Wait a minute, then try again." },
  email_not_verified: {
    title: "Confirm your email first.",
    body: "Open the confirmation email from your sign-in provider, then sign in again.",
  },
  action_unavailable: {
    title: "That change isn't available here.",
    body: "Your sign-in provider doesn't offer it on this server. Use its own account page instead.",
  },
  internal: { title: "Something went wrong signing you in.", body: "Try again. If it keeps happening, contact support." },
};

/** The page a failed sign-in lands on: what happened in plain words and a way to start again. */
export function SignInProblem({ reason, signInHref, other }: { reason?: string; signInHref: string; other?: { href: string; label: string } }) {
  const r = reasons[reason ?? ""] ?? reasons.expired!;
  return (
    <AuthScreen>
      <section aria-labelledby="problem-heading" className="rounded-xl border bg-card p-6 shadow-sm sm:p-8">
        <span aria-hidden className="grid size-10 place-items-center rounded-lg bg-warning-soft text-warning">
          <AlertCircle className="size-5" />
        </span>
        <h1 id="problem-heading" className="mt-5 text-xl font-semibold tracking-tight">
          {r.title}
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{r.body}</p>
        <a href={signInHref} className={`mt-6 w-full ${buttonClass.primary}`}>
          Sign in again
          <ArrowRight aria-hidden />
        </a>
        {other ? (
          <p className="mt-4 text-center text-sm">
            <a href={other.href} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              {other.label}
            </a>
          </p>
        ) : null}
      </section>
    </AuthScreen>
  );
}
