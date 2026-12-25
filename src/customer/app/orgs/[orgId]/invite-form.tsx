"use client";

import { Role } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { SelectField } from "@patchpilot/ui/select-field";
import { buttonClass } from "@patchpilot/ui/buttons";
import { OneTimeSecret } from "@patchpilot/ui/one-time-secret";
import { TextField } from "@patchpilot/ui/text-field";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { listStyle } from "../../list-styles";
import { invitableRoles } from "../../permissions";
import { roleLabel } from "../../role-label";
import { useEndSessionOnUnauthenticated } from "../../session";
import { inviteEmailError } from "./invite-email";
import { orgKeys } from "./queries";

/** The link the invitee opens; the token sits in the fragment, so browsers never send it to a server or in a Referer. */
export function invitationLink(origin: string, token: string) {
  return `${origin}/invitations/accept#token=${encodeURIComponent(token)}`;
}

type Issued = { email: string; link: string };

/** Invites one address with a role. The one-time link lives only in this component's state. */
export function InviteForm({ orgId, myRole }: { orgId: string; myRole: Role }) {
  const input = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const roles = invitableRoles(myRole);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>(Role.VIEWER);
  const [fieldError, setFieldError] = useState<string>();
  const [issued, setIssued] = useState<Issued>();
  const invite = useMutation({
    mutationFn: (vars: { email: string; role: Role }) => api.organizations.createInvitation({ organizationId: orgId, ...vars }),
    gcTime: 0,
  });
  useEndSessionOnUnauthenticated(invite.error);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problem = inviteEmailError(email);
    setFieldError(problem);
    if (problem) {
      input.current?.focus();
      return;
    }
    try {
      const res = await invite.mutateAsync({ email: email.trim(), role });
      setIssued({ email: res.invitation?.email ?? email.trim(), link: invitationLink(window.location.origin, res.token) });
      invite.reset();
      setEmail("");
      void client.invalidateQueries({ queryKey: orgKeys.invitations(orgId) });
    } catch (error) {
      if (rpcCode(error) === "invalid_argument") {
        setFieldError("The API rejected this address. Enter one email address.");
        input.current?.focus();
      }
    }
  }

  if (issued) {
    return (
      <OneTimeSecret title={`Invitation created for ${issued.email}.`} label="Invitation link" value={issued.link} onDone={() => setIssued(undefined)}>
        Copy this link and send it to them. It&apos;s shown only once, works for 7 days, and only for {issued.email}.
      </OneTimeSecret>
    );
  }

  const failed = invite.isError && rpcCode(invite.error) !== "invalid_argument";
  return (
    <form onSubmit={submit} noValidate aria-label="Invite a member" className={listStyle.panel}>
      <div className="flex flex-wrap items-start gap-4">
        <TextField
          ref={input}
          className="w-full max-w-md"
          label="Email address"
          type="email"
          name="email"
          autoComplete="off"
          spellCheck={false}
          value={email}
          onChange={(e) => (setEmail(e.target.value), setFieldError(undefined))}
          onBlur={() => email && setFieldError(inviteEmailError(email))}
          hint="The invitation only works for this address."
          error={fieldError}
        />
        <SelectField
          className="w-full sm:w-48"
          label="Role"
          value={String(role)}
          onValueChange={(v) => setRole(Number(v) as Role)}
          options={roles.map((r) => ({ value: String(r), label: roleLabel(r) }))}
        />
      </div>
      <button type="submit" disabled={invite.isPending} className={`mt-4 ${buttonClass.primary}`}>
        {invite.isPending ? "Creating invitation…" : "Create invitation"}
      </button>
      {failed ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(invite.error, { already_exists: "That person is already a member.", aborted: "All of your plan's seats are taken. Approvers don't take a seat; for anyone else, choose a bigger plan under Billing." })}
        </p>
      ) : null}
    </form>
  );
}
