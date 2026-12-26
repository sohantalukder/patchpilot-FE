"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Badge } from "@patchpilot/ui/components/badge";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Mail } from "lucide-react";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { meKey, useMe } from "../../../session";
import { signInHref } from "../../../sign-in-card";
import { SettingRow } from "./setting-row";

/**
 * The emailed sign-in code (ADR-0003 3e): on by default, and each person may turn it off for ordinary sign-ins.
 * Turning it off needs a sign-in in the last 10 minutes that proved a second factor; approvals and other step-up
 * actions ask for the code either way.
 */
export function SignInCodeRow() {
  const me = useMe();
  const client = useQueryClient();
  const set = useMutation({
    mutationFn: (on: boolean) => api.session.setSignInCode({ on }),
    onSuccess: () => void client.invalidateQueries({ queryKey: meKey }),
  });
  const code = me?.signInCode;
  if (!code?.available) return null;
  const on = code.on;
  const here = typeof window === "undefined" ? "/" : window.location.pathname;
  return (
    <SettingRow
      icon={Mail}
      title="Email code at sign-in"
      status={<Badge variant={on ? "success" : "warning"}>{on ? "On" : "Off"}</Badge>}
      action={
        on ? (
          <ConfirmButton label="Turn off" confirmLabel="Sign in with password only" onConfirm={() => set.mutate(false)} pending={set.isPending} />
        ) : (
          <button type="button" className={buttonClass.primary} disabled={set.isPending} onClick={() => set.mutate(true)}>
            Turn on
          </button>
        )
      }
    >
      {on
        ? "Each time you sign in without your authenticator app, we email you a 6-digit code to finish."
        : "You sign in with your password alone. Anyone who learns it can get in, so we recommend turning this back on."}{" "}
      Approvals, exports and support access always ask for the code.
      {set.isError ? (
        rpcCode(set.error) === "failed_precondition" ? (
          <span role="alert" className="block text-warning">
            To turn it off,{" "}
            <a href={signInHref(here, true)} className="font-medium underline underline-offset-4">
              sign in again
            </a>{" "}
            with your code or authenticator app, then try within 10 minutes.
          </span>
        ) : (
          <span role="alert" className="block text-destructive">
            {actionErrorMessage(set.error, {})}
          </span>
        )
      ) : null}
    </SettingRow>
  );
}
