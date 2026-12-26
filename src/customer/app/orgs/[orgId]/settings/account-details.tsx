"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Initial } from "@patchpilot/ui/initial";
import { Section } from "@patchpilot/ui/page";
import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";

import { useMe } from "../../../session";
import { accountChangeHref } from "../../../sign-in-card";

/**
 * The signed-in person's name, username, email and password. The sign-in provider owns all four (ADR-0003):
 * each change opens its own form and comes back, and PatchPilot shows the new details from that sign-in on.
 */
export function AccountDetails() {
  const me = useMe();
  if (!me) return null;
  const here = typeof window === "undefined" ? "/" : window.location.pathname;
  const options = me.account;
  const manage = me.twoFactor?.manageUrl;
  const action = (available: boolean | undefined, kind: "profile" | "email" | "password", label: string) =>
    available ? (
      <a href={accountChangeHref(here, kind)} className={buttonClass.secondary}>
        {label}
      </a>
    ) : manage ? (
      <a href={manage} target="_blank" rel="noreferrer" className={buttonClass.secondary}>
        {label}
        <ExternalLink aria-hidden className="size-4" />
        <span className="sr-only">(opens your sign-in provider in a new tab)</span>
      </a>
    ) : null;
  const name = me.displayName || me.username || me.email || "You";
  return (
    <>
      <div className="flex items-center gap-4 rounded-lg border border-border p-4">
        <Initial name={name} className="size-12 text-base" />
        <div className="min-w-0">
          <p className="truncate text-base font-semibold">{name}</p>
          <p className="truncate text-sm text-muted-foreground">
            {[me.username ? `@${me.username}` : "", me.email].filter(Boolean).join(" · ") || "No email on file"}
          </p>
        </div>
      </div>
      <Section id="profile" title="Profile" description="How you appear to teammates in every organization.">
        <div className="divide-y divide-border rounded-lg border border-border">
          <Row label="Name" value={me.displayName || <Missing />} detail="Shown on approvals, activity and invitations." action={action(options?.editProfile, "profile", "Edit profile")} />
          <Row label="Username" value={me.username ? <span className="font-mono text-[13px]">{me.username}</span> : <Missing />} detail="What you can sign in with, besides your email." />
        </div>
      </Section>
      <Section id="sign-in" title="Sign-in" description="Your sign-in provider keeps these; PatchPilot never sees your password.">
        <div className="divide-y divide-border rounded-lg border border-border">
          <Row
            label="Email"
            value={
              me.email ? (
                <span className="flex flex-wrap items-center gap-2">
                  <span className="break-all">{me.email}</span>
                  <Badge variant="success">Verified</Badge>
                </span>
              ) : (
                <Missing>No verified email</Missing>
              )
            }
            detail="Where invitations and account notices go. A new address is used once you confirm it from the email we send."
            action={action(options?.changeEmail, "email", "Change email")}
          />
          <Row
            label="Password"
            value={<span aria-label="Hidden" className="tracking-[0.2em] text-muted-foreground">••••••••</span>}
            detail="You may be asked for your current password first. Forgot it? Sign out and choose Forgot password on the sign-in page."
            action={action(options?.changePassword, "password", "Change password")}
          />
        </div>
      </Section>
    </>
  );
}

function Row({ label, value, detail, action }: { label: string; value: ReactNode; detail: string; action?: ReactNode }) {
  return (
    <div className="grid gap-3 p-4 sm:grid-cols-[10rem_1fr_auto] sm:items-center sm:gap-6">
      <p className="text-sm font-medium">{label}</p>
      <div className="min-w-0 space-y-1">
        <div className="text-sm">{value}</div>
        <p className="max-w-prose text-xs text-muted-foreground">{detail}</p>
      </div>
      {action ? <div className="sm:justify-self-end">{action}</div> : null}
    </div>
  );
}

function Missing({ children = "Not set" }: { children?: ReactNode }) {
  return <span className="text-muted-foreground">{children}</span>;
}
