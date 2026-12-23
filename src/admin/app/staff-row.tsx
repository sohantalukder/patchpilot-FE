"use client";

import { timestampDate } from "@bufbuild/protobuf/wkt";
import type { StaffMember, StaffRole } from "@patchpilot/api/admin";
import { rpcCode } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";

import { api } from "./api";
import { useEndSessionOnUnauthenticated } from "./session";
import { staffSignInHref } from "./sign-in";
import { staffKey } from "./staff-query";
import { staffRoleLabel, staffRoles } from "./staff-role-label";

const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

type Change = { kind: "grant" | "revoke"; role: StaffRole };

/** One staff member: roles with revoke, and grant for roles they lack. Not offered on your own row. */
export function StaffRow({ member, isMe }: { member: StaffMember; isMe: boolean }) {
  const id = useId();
  const client = useQueryClient();
  const missing = staffRoles.filter((r) => !member.roles.includes(r));
  const [toGrant, setToGrant] = useState<StaffRole | undefined>(missing[0]);
  const change = useMutation({
    mutationFn: async ({ kind, role }: Change) => {
      const req = { identityId: member.identityId, role };
      await (kind === "grant" ? api.staff.grantStaffRole(req) : api.staff.revokeStaffRole(req));
    },
    onSuccess: () => client.invalidateQueries({ queryKey: staffKey }),
  });
  useEndSessionOnUnauthenticated(change.error);

  const name = member.displayName || member.email || "Unnamed staff member";
  const lastLogin = member.lastLoginTime ? timestampDate(member.lastLoginTime) : undefined;
  const grantable = missing.includes(toGrant as StaffRole) ? toGrant : missing[0];
  return (
    <li className="space-y-3 p-4 sm:px-6">
      <div className="min-w-0">
        <p className="break-words font-medium">
          {name}
          {isMe ? <span className="ml-2 text-sm font-normal text-muted-foreground">(you)</span> : null}
        </p>
        {member.displayName && member.email ? <p className="break-all text-sm text-muted-foreground">{member.email}</p> : null}
        <p className="text-sm text-muted-foreground">
          {lastLogin ? (
            <>
              Last sign-in <time dateTime={lastLogin.toISOString()}>{dateTimeFormat.format(lastLogin)}</time>
            </>
          ) : (
            "Never signed in"
          )}
        </p>
      </div>
      <ul aria-label={`Roles of ${name}`} className="flex flex-wrap gap-2">
        {member.roles.length === 0 ? <li className="text-sm text-muted-foreground">No roles</li> : null}
        {member.roles.map((role) => (
          <li key={role} className="flex flex-wrap items-center gap-2 rounded-md border border-border px-3 py-1">
            <span className="text-sm">{staffRoleLabel(role)}</span>
            {isMe ? null : (
              <ConfirmButton
                label="Revoke"
                confirmLabel={`Revoke ${staffRoleLabel(role)}`}
                onConfirm={() => change.mutate({ kind: "revoke", role })}
                pending={change.isPending}
              />
            )}
          </li>
        ))}
      </ul>
      {!isMe && grantable !== undefined ? (
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor={`${id}-grant`} className="block text-sm font-medium">
              Grant a role
            </label>
            <select
              id={`${id}-grant`}
              value={grantable}
              onChange={(e) => setToGrant(Number(e.target.value) as StaffRole)}
              className="mt-2 min-h-11 rounded-md border border-border bg-background px-3 text-base"
            >
              {missing.map((role) => (
                <option key={role} value={role}>
                  {staffRoleLabel(role)}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => change.mutate({ kind: "grant", role: grantable })}
            disabled={change.isPending}
            className={buttonClass.primary}
          >
            Grant
          </button>
        </div>
      ) : null}
      {change.isError ? <ChangeError error={change.error} /> : null}
    </li>
  );
}

/** FAILED_PRECONDITION on a role change means the sign-in is too old (self-changes are never offered), so offer step-up. */
function ChangeError({ error }: { error: unknown }) {
  const code = rpcCode(error);
  if (code === "failed_precondition") {
    return (
      <div role="alert" className="rounded-md border border-warning p-3 text-sm">
        <p>For security, confirm it&apos;s you: sign in again, then repeat the change.</p>
        <a href={staffSignInHref("/", true)} className={`mt-2 ${buttonClass.secondary}`}>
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
