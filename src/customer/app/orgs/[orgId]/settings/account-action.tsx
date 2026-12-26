"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { ExternalLink } from "lucide-react";

import { useMe } from "../../../session";
import { accountChangeHref } from "../../../sign-in-card";

type Kind = "profile" | "email" | "password";
const offered = { profile: "editProfile", email: "changeEmail", password: "changePassword" } as const;

/**
 * A button that changes one account detail at the sign-in provider (ADR-0003): its own form when the provider
 * offers one, which comes back here, else the provider's account page in a new tab; nothing when neither exists.
 */
export function AccountAction({ kind, label, primary = false }: { kind: Kind; label: string; primary?: boolean }) {
  const me = useMe();
  const className = primary ? buttonClass.primary : buttonClass.secondary;
  if (me?.account?.[offered[kind]]) {
    return (
      <a href={accountChangeHref(window.location.pathname, kind)} className={className}>
        {label}
      </a>
    );
  }
  const manage = me?.twoFactor?.manageUrl;
  if (!manage) return null;
  return (
    <a href={manage} target="_blank" rel="noreferrer" className={className}>
      {label}
      <ExternalLink aria-hidden className="size-4" />
      <span className="sr-only">(opens your sign-in provider in a new tab)</span>
    </a>
  );
}
