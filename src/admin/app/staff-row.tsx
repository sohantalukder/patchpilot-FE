"use client";

import { timestampDate } from "@bufbuild/protobuf/wkt";
import type { StaffMember, StaffRole } from "@patchpilot/api/admin";
import { rpcCode } from "@patchpilot/api/errors";
import { SelectField } from "@patchpilot/ui/select-field";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Badge } from "@patchpilot/ui/components/badge";
import { TableCell, TableRow } from "@patchpilot/ui/components/table";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { api } from "./api";
import { useEndSessionOnUnauthenticated } from "./session";
import { staffSignInHref } from "./sign-in";
import { staffKey } from "./staff-query";
import { staffRoleLabel, staffRoles } from "./staff-role-label";

const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

type Change = { kind: "grant" | "revoke"; role: StaffRole };

/** One staff member: roles with revoke, and grant for roles they lack. Not offered on your own row. */
export function StaffRow({ member, isMe }: { member: StaffMember; isMe: boolean }) {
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
    <TableRow className="align-top hover:bg-muted/30">
      <TableCell className="min-w-48 px-4 py-3.5 whitespace-normal">
        <p className="break-words text-sm font-medium">
          {name}
          {isMe ? <span className="ml-2 text-sm font-normal text-muted-foreground">(you)</span> : null}
        </p>
        {member.displayName && member.email ? <p className="break-all text-sm text-muted-foreground">{member.email}</p> : null}
      </TableCell>
      <TableCell className="px-4 py-3.5 text-sm text-muted-foreground">
        {lastLogin ? (
          <>
            <span className="sr-only">Last sign-in </span>
            <time dateTime={lastLogin.toISOString()} className="text-foreground tabular-nums">
              {dateTimeFormat.format(lastLogin)}
            </time>
          </>
        ) : (
          "Never signed in"
        )}
      </TableCell>
      <TableCell className="px-4 py-3.5 whitespace-normal">
        <ul aria-label={`Roles of ${name}`} className="flex flex-wrap gap-2">
          {member.roles.length === 0 ? <li className="text-sm text-muted-foreground">No roles</li> : null}
          {member.roles.map((role) => (
            <li key={role} className="flex flex-wrap items-center gap-1.5">
              <Badge variant="neutral">{staffRoleLabel(role)}</Badge>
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
        {change.isError ? (
          <div className="mt-3">
            <ChangeError error={change.error} />
          </div>
        ) : null}
      </TableCell>
      <TableCell className="px-4 py-3.5">
        {!isMe && grantable !== undefined ? (
          <div className="flex flex-wrap items-center gap-2">
            <SelectField
              hideLabel
              label="Grant a role"
              className="w-44"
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
        ) : (
          <span className="text-sm text-muted-foreground">{isMe ? "Not on your own account" : "Has every role"}</span>
        )}
      </TableCell>
    </TableRow>
  );
}

/** FAILED_PRECONDITION on a role change means the sign-in is too old (self-changes are never offered), so offer step-up. */
function ChangeError({ error }: { error: unknown }) {
  const code = rpcCode(error);
  if (code === "failed_precondition") {
    return (
      <div role="alert" className="rounded-lg border border-warning/30 bg-warning-soft p-3 text-sm">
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
