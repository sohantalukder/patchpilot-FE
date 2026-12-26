"use client";

import { timestampDate } from "@bufbuild/protobuf/wkt";
import type { StaffMember, StaffRole } from "@patchpilot/api/admin";
import { rpcCode } from "@patchpilot/api/errors";
import { SelectField } from "@patchpilot/ui/select-field";
import { buttonClass } from "@patchpilot/ui/buttons";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { api } from "./api";
import { RoleChip } from "./role-chip";
import { useEndSessionOnUnauthenticated } from "./session";
import { staffSignInHref } from "./sign-in";
import { staffKey } from "./staff-query";
import { staffRoleLabel, staffRoles } from "./staff-role-label";

const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

/** Column layout shared by the list header and each row; rows stack into labelled fields below md. */
export const staffGrid = "md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1.2fr)] md:gap-4";

/** Field label: visible when the row is stacked, screen-reader only once the list header shows the columns. */
const fieldLabel = "mb-1 block text-xs font-medium text-muted-foreground md:sr-only";

type Change = { kind: "grant" | "revoke"; role: StaffRole } | { kind: "end" };

/** One staff member: roles with revoke, grant for roles they lack, and ending all their sessions. Not offered on your own row. */
export function StaffRow({ member, isMe }: { member: StaffMember; isMe: boolean }) {
  const client = useQueryClient();
  const missing = staffRoles.filter((r) => !member.roles.includes(r));
  const [toGrant, setToGrant] = useState<StaffRole | undefined>(missing[0]);
  const change = useMutation({
    mutationFn: async (c: Change) => {
      if (c.kind === "end") {
        await api.staff.endStaffSessions({ identityId: member.identityId });
        return;
      }
      const req = { identityId: member.identityId, role: c.role };
      await (c.kind === "grant" ? api.staff.grantStaffRole(req) : api.staff.revokeStaffRole(req));
    },
    onSuccess: () => client.invalidateQueries({ queryKey: staffKey }),
  });
  useEndSessionOnUnauthenticated(change.error);

  const name = member.displayName || member.email || "Unnamed staff member";
  const lastLogin = member.lastLoginTime ? timestampDate(member.lastLoginTime) : undefined;
  const grantable = missing.includes(toGrant as StaffRole) ? toGrant : missing[0];
  return (
    <li className={`grid gap-4 px-4 py-4 md:items-center ${staffGrid}`}>
      <div className="min-w-0">
        <p className="break-words text-sm font-medium">
          {name}
          {isMe ? <span className="ml-2 font-normal text-muted-foreground">(you)</span> : null}
        </p>
        {member.displayName && member.email ? <p className="break-all text-sm text-muted-foreground">{member.email}</p> : null}
      </div>
      <div className="text-sm">
        <span className={fieldLabel}>Last sign-in</span>
        {lastLogin ? (
          <time dateTime={lastLogin.toISOString()} className="tabular-nums">
            {dateTimeFormat.format(lastLogin)}
          </time>
        ) : (
          <span className="text-muted-foreground">Never signed in</span>
        )}
      </div>
      <div className="min-w-0">
        <span className={fieldLabel}>Roles</span>
        <ul aria-label={`Roles of ${name}`} className="flex flex-wrap items-center gap-2">
          {member.roles.length === 0 ? <li className="text-sm text-muted-foreground">No roles</li> : null}
          {member.roles.map((role) => (
            <li key={role}>
              <RoleChip
                label={staffRoleLabel(role)}
                onRevoke={isMe ? undefined : () => change.mutate({ kind: "revoke", role })}
                pending={change.isPending}
              />
            </li>
          ))}
        </ul>
        {change.isError ? (
          <div className="mt-3">
            <ChangeError error={change.error} />
          </div>
        ) : null}
      </div>
      <div className="min-w-0">
        {!isMe && grantable !== undefined ? (
          <>
            <span className={fieldLabel} aria-hidden>
              Grant a role
            </span>
            <div className="flex items-center gap-2">
              <SelectField
                hideLabel
                label="Grant a role"
                className="min-w-0 flex-1 md:max-w-44"
                value={String(grantable)}
                onValueChange={(v) => setToGrant(Number(v) as StaffRole)}
                options={missing.map((role) => ({ value: String(role), label: staffRoleLabel(role) }))}
              />
              <button
                type="button"
                onClick={() => change.mutate({ kind: "grant", role: grantable })}
                disabled={change.isPending}
                className={buttonClass.primary}
              >
                Grant
              </button>
            </div>
          </>
        ) : (
          <span className="text-sm text-muted-foreground">{isMe ? "Not on your own account" : "Has every role"}</span>
        )}
        {!isMe ? (
          <div className="mt-3">
            <ConfirmButton
              label="End sessions"
              confirmLabel={`Sign ${name} out everywhere`}
              onConfirm={() => change.mutate({ kind: "end" })}
              pending={change.isPending}
            />
          </div>
        ) : null}
        {change.isSuccess && change.variables?.kind === "end" ? (
          <p role="status" className="mt-2 text-sm text-muted-foreground">
            Signed out everywhere.
          </p>
        ) : null}
      </div>
    </li>
  );
}

/** FAILED_PRECONDITION on a role change means the sign-in is too old (self-changes are never offered), so offer step-up. */
function ChangeError({ error }: { error: unknown }) {
  const code = rpcCode(error);
  if (code === "failed_precondition") {
    return (
      <div role="alert" className="rounded-lg border border-warning/30 bg-warning-soft p-3 text-sm">
        <p>For security, confirm it&apos;s you: sign in again, then repeat the change.</p>
        <a href={staffSignInHref("/staff", true)} className={`mt-2 ${buttonClass.secondary}`}>
          Sign in again
        </a>
      </div>
    );
  }
  const copy =
    code === "permission_denied"
      ? "You don't have permission to change staff roles."
      : code === "not_found"
        ? "That staff member no longer exists. Refresh the page."
        : "Something went wrong. Try again.";
  return (
    <p role="alert" className="text-sm text-destructive">
      {copy}
    </p>
  );
}
