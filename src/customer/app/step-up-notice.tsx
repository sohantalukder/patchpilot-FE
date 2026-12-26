"use client";

import { useMe } from "./session";
import { signInHref, twoFactorSetupHref } from "./sign-in-card";

/**
 * What to do when the API asks for a recent sign-in before a risky action.
 * When the server requires two-factor for these actions and this person has
 * none and the server sends no sign-in codes, signing in again would not help: offer to turn it on instead (that
 * sign-in also counts as the fresh one).
 */
export function StepUpNotice({ returnTo, then, lead = "Confirm it's you first:", className = "text-sm text-warning" }: {
  returnTo: string;
  then: string;
  lead?: string;
  className?: string;
}) {
  const me = useMe();
  const twoFactor = me?.twoFactor;
  const link = "font-medium underline underline-offset-4";
  // With sign-in codes on the server, signing in again with the emailed code counts as two-factor.
  if (twoFactor?.requiredForStepUp && !twoFactor.enabled && !me?.signInCode?.available) {
    return (
      <p role="alert" className={className}>
        This needs two-factor authentication.{" "}
        {twoFactor.setupAvailable ? (
          <a href={twoFactorSetupHref(returnTo)} className={link}>
            Turn it on
          </a>
        ) : twoFactor.manageUrl ? (
          <>
            <a href={twoFactor.manageUrl} className={link} target="_blank" rel="noreferrer">
              Set it up at your sign-in provider
            </a>
            , then{" "}
            <a href={signInHref(returnTo, true)} className={link}>
              sign in again
            </a>
          </>
        ) : (
          "Ask your sign-in provider to set it up, then sign in again"
        )}
        , then {then}.
      </p>
    );
  }
  return (
    <p role="alert" className={className}>
      {lead}{" "}
      <a href={signInHref(returnTo, true)} className={link}>
        sign in again
      </a>
      , then {then}.
    </p>
  );
}
