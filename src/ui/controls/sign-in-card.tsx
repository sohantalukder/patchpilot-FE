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
  /**
   * A brand panel beside the form from lg up. With it, the page splits in two and the form sits unboxed on the page,
   * with `secondary` as a full button; without it, the form is the centred card.
   */
  aside?: ReactNode;
};

/** Shown when the API reports no valid session: logo, one line, one sign-in action. */
export function SignInCard({ href, title = "Sign in to PatchPilot", children, badge, below, secondary, aside }: Props) {
  if (aside) {
    return (
      <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="sticky top-0 hidden h-dvh border-r bg-card lg:block">{aside}</div>
        <div className="flex min-h-dvh flex-col px-4 py-10 sm:px-8">
          <section aria-labelledby="sign-in-heading" className="m-auto w-full max-w-sm">
            <LogoMark className="size-10 lg:hidden" />
            {badge ? <div className="mt-5">{badge}</div> : null}
            <h1 id="sign-in-heading" className="mt-6 text-[28px] leading-tight font-semibold tracking-tight lg:mt-0">
              {title}
            </h1>
            <div className="mt-2 text-sm leading-6 text-pretty text-muted-foreground">{children}</div>
            <a href={href} className={`mt-8 h-11 w-full ${buttonClass.primary}`}>
              Sign in
              <ArrowRight aria-hidden />
            </a>
            {secondary ? (
              <>
                <p className="mt-6 text-sm text-muted-foreground">{secondary.lead}</p>
                <a href={secondary.href} className={`mt-2 h-11 w-full ${buttonClass.secondary}`}>
                  {secondary.label}
                </a>
              </>
            ) : null}
          </section>
          {below ? <div className="mx-auto mt-10 w-full max-w-sm border-t pt-4 text-muted-foreground">{below}</div> : null}
        </div>
      </div>
    );
  }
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
