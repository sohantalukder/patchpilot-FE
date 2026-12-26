import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

import { LogoMark } from "../brand/logo";
import { buttonClass } from "./buttons";

/** Full-viewport centered stage for the signed-out screens: sign-in, session check, errors. Faint grid, no motion. */
export function AuthScreen({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-muted/40 px-4 py-12">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] bg-[size:48px_48px] opacity-60 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_45%,#000_30%,transparent_100%)]"
      />
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}

type Props = {
  /** The app's sign-in URL; a plain navigation into the API's OIDC redirect flow. */
  href: string;
  title?: string;
  /** The one line under the title. */
  children: ReactNode;
  /** Above the title, e.g. the staff console marker. */
  badge?: ReactNode;
  /** Under the card, e.g. the live API status. */
  below?: ReactNode;
  /** A second way in under the button, e.g. creating an account. */
  secondary?: { href: string; label: string; lead: string };
};

/** Shown when the API reports no valid session: logo, one line, one sign-in action. */
export function SignInCard({ href, title = "Sign in to PatchPilot", children, badge, below, secondary }: Props) {
  return (
    <AuthScreen>
      <section aria-labelledby="sign-in-heading" className="rounded-xl border bg-card p-6 shadow-sm sm:p-8">
        <LogoMark className="size-10" />
        {badge ? <div className="mt-5">{badge}</div> : null}
        <h1 id="sign-in-heading" className="mt-5 text-xl font-semibold tracking-tight">
          {title}
        </h1>
        <div className="mt-1.5 text-sm leading-6 text-muted-foreground">{children}</div>
        <a href={href} className={`mt-6 w-full ${buttonClass.primary}`}>
          Sign in
          <ArrowRight aria-hidden />
        </a>
        {secondary ? (
          <p className="mt-4 text-center text-sm text-muted-foreground">
            {secondary.lead}{" "}
            <a href={secondary.href} className="font-medium text-foreground underline underline-offset-4 hover:text-brand">
              {secondary.label}
            </a>
          </p>
        ) : null}
      </section>
      {below ? <div className="mt-4 rounded-xl border bg-card/80 px-4 py-3 shadow-xs backdrop-blur-sm">{below}</div> : null}
    </AuthScreen>
  );
}
