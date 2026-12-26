"use client";

import { isUnauthenticated } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Badge } from "@patchpilot/ui/components/badge";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { Section } from "@patchpilot/ui/page";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, KeyRound, LogOut, ShieldCheck } from "lucide-react";

import { api } from "../../../api";
import { endSession, useMe } from "../../../session";
import { twoFactorSetupHref } from "../../../sign-in-card";
import { AccountAction } from "./account-action";
import { SettingList, SettingRow } from "./setting-row";
import { SignInCodeRow } from "./sign-in-code-row";

/**
 * The signed-in person's own security, the same in every organization. The password and the second factor live at
 * the sign-in provider (ADR-0003); PatchPilot shows what the latest sign-in proved and hands off to the provider.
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
    <div className="max-w-3xl space-y-10">
      <Section id="sign-in" title="Sign-in" description="How you prove it's you. Your sign-in provider keeps these; PatchPilot never sees your password.">
        <SettingList>
          <SettingRow icon={KeyRound} title="Password" action={<AccountAction kind="password" label="Change password" />}>
            You may be asked for your current password first. Forgot it? Sign out, then choose Forgot password on the sign-in page.
          </SettingRow>
          <SettingRow
            icon={ShieldCheck}
            title="Two-factor authentication"
            status={<Badge variant={on ? "success" : "neutral"}>{on ? "On" : "Off"}</Badge>}
            action={
              <>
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
              </>
            }
          >
            {on
              ? "You sign in with your password and a code from your authenticator app."
              : me?.signInCode?.available
                ? "An authenticator app is faster than an emailed code and works offline."
                : "Add an authenticator app as a second step when you sign in."}
            {tf?.requiredForStepUp && !on && !me?.signInCode?.available ? " Approvals, exports and support access need it." : ""}
            <span className="block text-xs">As of your last sign-in.</span>
          </SettingRow>
          <SignInCodeRow />
        </SettingList>
      </Section>

      <Section id="sessions" title="Sessions" description="Where you're signed in to PatchPilot.">
        <SettingList>
          <SettingRow
            icon={LogOut}
            title="Sign out everywhere"
            action={<ConfirmButton label="Sign out everywhere" confirmLabel="Sign out on all devices" onConfirm={() => everywhere.mutate()} pending={everywhere.isPending} />}
          >
            Ends your sessions on every device and browser, this one included. Do this if you lost a device or think someone else signed in.
            {everywhere.isError && !isUnauthenticated(everywhere.error) ? (
              <span role="alert" className="block text-destructive">
                Couldn&apos;t sign out everywhere. Try again.
              </span>
            ) : null}
          </SettingRow>
        </SettingList>
      </Section>
    </div>
  );
}
