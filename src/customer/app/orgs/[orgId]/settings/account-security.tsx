"use client";

import { isUnauthenticated } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Badge } from "@patchpilot/ui/components/badge";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { Section } from "@patchpilot/ui/page";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, ShieldCheck } from "lucide-react";

import { api } from "../../../api";
import { endSession, useMe } from "../../../session";
import { twoFactorSetupHref } from "../../../sign-in-card";

/**
 * The signed-in person's own security, the same in every organization. The
 * second factor lives at the sign-in provider (ADR-0003); PatchPilot shows what
 * the latest sign-in proved and hands off to the provider to set it up.
 */
export function AccountSecurity() {
  const me = useMe();
  const client = useQueryClient();
  const everywhere = useMutation({
    mutationFn: () => api.session.logoutEverywhere({}),
    onSuccess: () => endSession(client),
    onError: (error) => {
      if (isUnauthenticated(error)) endSession(client);
    },
  });
  const tf = me?.twoFactor;
  const on = !!tf?.enabled;
  return (
    <Section id="security" title="Your account" description="Applies to you in every organization.">
      <div className="divide-y divide-border rounded-lg border border-border">
        <div className="flex flex-wrap items-start justify-between gap-4 p-4">
          <div className="min-w-0 max-w-prose space-y-1">
            <h3 className="flex items-center gap-2 text-sm font-medium">
              Two-factor authentication
              <Badge variant={on ? "success" : "neutral"}>{on ? "On" : "Off"}</Badge>
            </h3>
            <p className="text-sm text-muted-foreground">
              {on
                ? "You sign in with your password and a code from your authenticator app."
                : "Add a code from an authenticator app to your sign-in, so a stolen password isn't enough."}
              {tf?.requiredForStepUp && !on ? " Approvals, exports and support access need it." : ""}
            </p>
            <p className="text-xs text-muted-foreground">As of your last sign-in.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {!on && tf?.setupAvailable ? (
              <a href={twoFactorSetupHref(window.location.pathname)} className={buttonClass.primary}>
                <ShieldCheck aria-hidden className="size-4" />
                Turn on
              </a>
            ) : null}
            {tf?.manageUrl && (on || !tf.setupAvailable) ? (
              <a href={tf.manageUrl} target="_blank" rel="noreferrer" className={buttonClass.secondary}>
                {on ? "Change or turn off" : "Set up"}
                <ExternalLink aria-hidden className="size-4" />
                <span className="sr-only">(opens your sign-in provider in a new tab)</span>
              </a>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4 p-4">
          <div className="min-w-0 max-w-prose space-y-1">
            <h3 className="text-sm font-medium">Sign out everywhere</h3>
            <p className="text-sm text-muted-foreground">Ends your sessions on every device and browser, this one included.</p>
            {everywhere.isError && !isUnauthenticated(everywhere.error) ? (
              <p role="alert" className="text-sm text-destructive">
                Couldn&apos;t sign out everywhere. Try again.
              </p>
            ) : null}
          </div>
          <ConfirmButton label="Sign out everywhere" confirmLabel="Sign out on all devices" onConfirm={() => everywhere.mutate()} pending={everywhere.isPending} />
        </div>
      </div>
    </Section>
  );
}
