import type { ReactNode } from "react";

import { buttonClass } from "./buttons";

type Props = {
  /** The app's sign-in URL; a plain navigation into the API's OIDC redirect flow. */
  href: string;
  title?: string;
  children: ReactNode;
};

/** Shown when the API reports no valid session. */
export function SignInCard({ href, title = "Sign in to PatchPilot", children }: Props) {
  return (
    <section aria-labelledby="sign-in-heading" className="max-w-xl rounded-lg border border-border bg-card p-6 sm:p-8">
      <h1 id="sign-in-heading" className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
        {title}
      </h1>
      <div className="mt-2 leading-7 text-muted-foreground">{children}</div>
      <a href={href} className={`mt-6 ${buttonClass.primary}`}>
        Sign in
      </a>
    </section>
  );
}
