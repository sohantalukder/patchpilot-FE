"use client";

import { Badge } from "@patchpilot/ui/components/badge";
import { Initial } from "@patchpilot/ui/initial";
import { Section, panelClass } from "@patchpilot/ui/page";
import { AtSign, Mail, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { routes } from "../../../routes";
import { useMe } from "../../../session";
import { buttonClass } from "@patchpilot/ui/buttons";

import { AccountAction } from "./account-action";
import { EditProfileDialog } from "./edit-profile-dialog";
import { SettingList, SettingRow } from "./setting-row";

/**
 * The signed-in person's name, username and email. The sign-in provider owns them (ADR-0003): each change opens
 * its own form and comes back, and PatchPilot shows the new details from that sign-in on. The password is on Security.
 */
export function AccountDetails({ orgId }: { orgId: string }) {
  const me = useMe();
  const [editing, setEditing] = useState(false);
  if (!me) return null;
  const name = me.displayName || me.username || me.email || "You";
  return (
    <div className="max-w-3xl space-y-10">
      <div className={`flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6 ${panelClass}`}>
        <Initial name={name} className="size-16 text-xl ring-4 ring-brand/15" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-lg font-semibold tracking-tight">{name}</p>
          {me.username ? <p className="truncate font-mono text-[13px] text-muted-foreground">@{me.username}</p> : null}
          {me.email ? <p className="truncate text-sm text-muted-foreground">{me.email}</p> : null}
        </div>
        {me.account?.editProfileInline ? (
          <button type="button" className={buttonClass.secondary} onClick={() => setEditing(true)}>
            Edit profile
          </button>
        ) : (
          <AccountAction kind="profile" label="Edit profile" />
        )}
      </div>
      {editing ? <EditProfileDialog onClose={() => setEditing(false)} /> : null}

      <Section id="profile" title="Profile" description="How teammates see you, in every organization.">
        <SettingList>
          <SettingRow icon={UserRound} title="Name">
            {me.displayName ? <span className="text-foreground">{me.displayName}</span> : "Not set"}
            <span className="block text-xs">Shown on approvals, activity and invitations.</span>
          </SettingRow>
          <SettingRow icon={AtSign} title="Username">
            {me.username ? <span className="font-mono text-[13px] text-foreground">{me.username}</span> : "Not set"}
            <span className="block text-xs">You can sign in with it instead of your email.</span>
          </SettingRow>
        </SettingList>
      </Section>

      <Section id="email" title="Email" description="Where invitations, sign-in codes and account notices go.">
        <SettingList>
          <SettingRow
            icon={Mail}
            title={me.email ? <span className="break-all">{me.email}</span> : "No verified email"}
            status={me.email ? <Badge variant="success">Verified</Badge> : null}
            action={<AccountAction kind="email" label="Change email" />}
          >
            A new address takes over once you confirm it from the email we send there.
          </SettingRow>
        </SettingList>
      </Section>

      <p className="text-sm text-muted-foreground">
        Looking for your password or two-factor?{" "}
        <Link href={routes.settingsSecurity(orgId)} className="font-medium text-foreground underline-offset-4 hover:underline">
          Go to Security
        </Link>
      </p>
    </div>
  );
}
