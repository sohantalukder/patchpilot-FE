"use client";

import type { Member, Role } from "@patchpilot/api/customer";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { formatTimestamp } from "../../dates";
import { organizationsKey } from "../../organization-list-query";
import { assignableRoles } from "../../permissions";
import { roleLabel } from "../../role-label";
import { useEndSessionOnUnauthenticated } from "../../session";
import { orgKeys } from "./queries";

const keepOwner = "An organization must keep at least one owner. Make someone else an owner first.";

type Props = { orgId: string; member: Member; myRole: Role; isMe: boolean };

/** One member: name, role and join date, with role change and removal where allowed, and Leave for the caller. */
export function MemberRow({ orgId, member, myRole, isMe }: Props) {
  const client = useQueryClient();
  const router = useRouter();
  const assignable = assignableRoles(myRole);
  const canEdit = !isMe && assignable.includes(member.role);
  const name = member.displayName || member.email || "Unnamed member";

  const changeRole = useMutation({
    mutationFn: (role: Role) => api.organizations.changeMemberRole({ organizationId: orgId, memberId: member.id, role }),
    onSuccess: () => client.invalidateQueries({ queryKey: orgKeys.members(orgId) }),
  });
  const remove = useMutation({
    mutationFn: () => api.organizations.removeMember({ organizationId: orgId, memberId: member.id }),
    onSuccess: () => {
      if (isMe) {
        client.removeQueries({ queryKey: ["org", orgId] });
        void client.invalidateQueries({ queryKey: organizationsKey });
        router.push("/");
        return;
      }
      void client.invalidateQueries({ queryKey: orgKeys.members(orgId) });
    },
  });
  useEndSessionOnUnauthenticated(changeRole.error ?? remove.error);

  const failure = changeRole.error ?? remove.error;
  const joined = formatTimestamp(member.joinTime);
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
      <div className="min-w-0">
        <p className="break-words font-medium">
          {name}
          {isMe ? <span className="ml-2 text-sm font-normal text-muted-foreground">(you)</span> : null}
        </p>
        {member.displayName && member.email ? <p className="break-all text-sm text-muted-foreground">{member.email}</p> : null}
        {joined ? (
          <p className="text-sm text-muted-foreground">
            Joined <time dateTime={joined.iso}>{joined.text}</time>
          </p>
        ) : null}
        {failure ? (
          <p role="alert" className="mt-1 text-sm text-destructive">
            {actionErrorMessage(failure, { failed_precondition: keepOwner })}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {canEdit ? (
          <select
            aria-label={`Role for ${name}`}
            value={member.role}
            disabled={changeRole.isPending}
            onChange={(e) => changeRole.mutate(Number(e.target.value) as Role)}
            className="min-h-11 rounded-md border border-border bg-background px-3 text-sm"
          >
            {assignable.map((role) => (
              <option key={role} value={role}>
                {roleLabel(role)}
              </option>
            ))}
          </select>
        ) : (
          <span className="rounded-full border border-border px-2.5 py-0.5 text-sm text-muted-foreground">{roleLabel(member.role)}</span>
        )}
        {canEdit ? (
          <ConfirmButton label="Remove" confirmLabel={`Remove ${name}`} onConfirm={() => remove.mutate()} pending={remove.isPending} />
        ) : null}
        {isMe ? <ConfirmButton label="Leave" confirmLabel="Leave organization" onConfirm={() => remove.mutate()} pending={remove.isPending} /> : null}
      </div>
    </li>
  );
}
