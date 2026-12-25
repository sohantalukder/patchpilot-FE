"use client";

import type { Member, Role } from "@patchpilot/api/customer";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { SelectField } from "@patchpilot/ui/select-field";
import { Badge } from "@patchpilot/ui/components/badge";
import { ConfirmButton } from "@patchpilot/ui/confirm-button";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { formatTimestamp } from "../../dates";
import { listStyle } from "../../list-styles";
import { organizationsKey } from "../../organization-list-query";
import { assignableRoles } from "../../permissions";
import { roleLabel } from "../../role-label";
import { useEndSessionOnUnauthenticated } from "../../session";
import { orgKeys } from "./queries";

/** Column layout shared by the member list header and its rows. */
export const memberCols = "md:grid-cols-[minmax(0,1fr)_11rem_minmax(10rem,auto)]";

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
    <li className={`${listStyle.row} ${memberCols} border-t first:border-t-0`}>
      <div className="min-w-0">
        <p className="break-words font-semibold">
          {name}
          {isMe ? <span className="ml-2 text-xs font-normal text-muted-foreground">(you)</span> : null}
        </p>
        {member.displayName && member.email ? <p className="break-all text-sm text-muted-foreground">{member.email}</p> : null}
        {joined ? (
          <p className="text-xs text-muted-foreground">
            Joined <time dateTime={joined.iso} className="font-mono">{joined.text}</time>
          </p>
        ) : null}
        {failure ? (
          <p role="alert" className="mt-1 text-sm text-destructive">
            {actionErrorMessage(failure, { failed_precondition: keepOwner, aborted: "All of your plan's seats are taken. Approvers don't take a seat; for anyone else, choose a bigger plan under Billing." })}
          </p>
        ) : null}
      </div>
      <div>
        {canEdit ? (
          <SelectField
            hideLabel
            label={`Role for ${name}`}
            className="w-full max-w-44"
            value={String(member.role)}
            disabled={changeRole.isPending}
            onValueChange={(v) => changeRole.mutate(Number(v) as Role)}
            options={assignable.map((role) => ({ value: String(role), label: roleLabel(role) }))}
          />
        ) : (
          <Badge variant="neutral">{roleLabel(member.role)}</Badge>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 md:justify-end">
        {canEdit ? (
          <ConfirmButton label="Remove" confirmLabel={`Remove ${name}`} onConfirm={() => remove.mutate()} pending={remove.isPending} />
        ) : null}
        {isMe ? <ConfirmButton label="Leave" confirmLabel="Leave organization" onConfirm={() => remove.mutate()} pending={remove.isPending} /> : null}
      </div>
    </li>
  );
}
