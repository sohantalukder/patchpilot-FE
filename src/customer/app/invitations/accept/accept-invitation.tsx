"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { buttonClass } from "@patchpilot/ui/buttons";

import { actionErrorMessage } from "../../action-error";
import { api } from "../../api";
import { organizationsKey } from "../../organization-list-query";
import { roleLabel } from "../../role-label";
import { useEndSessionOnUnauthenticated, useMe } from "../../session";

const unusable =
  "This invitation can't be used. It may have expired, been revoked or already been used, or it was sent to a different email address than the one you're signed in with.";

type Props = {
  /** The token from the link, or null when the link was incomplete. */
  token: string | null;
  /** Called once the token is spent or known to be useless. */
  onSpent: () => void;
};

/** Joins an organization from an invitation link. Joining needs an explicit press, never just opening the link. */
export function AcceptInvitation({ token, onSpent }: Props) {
  const me = useMe();
  const client = useQueryClient();
  const accept = useMutation({
    mutationFn: (value: string) => api.organizations.acceptInvitation({ token: value }),
    onSuccess: () => {
      onSpent();
      void client.invalidateQueries({ queryKey: organizationsKey });
    },
    onError: (error) => {
      if (rpcCode(error) === "already_exists") onSpent();
    },
  });
  useEndSessionOnUnauthenticated(accept.error);

  if (accept.isSuccess && accept.data.organization) {
    const org = accept.data.organization;
    return (
      <section aria-labelledby="accept-heading" className="max-w-xl rounded-lg border border-success bg-card p-6 sm:p-8">
        <h1 id="accept-heading" className="font-heading text-2xl font-semibold tracking-tight">
          You joined {org.name}
        </h1>
        <p className="mt-2 text-muted-foreground">Your role: {roleLabel(org.myRole)}.</p>
        <Link href={`/orgs/${encodeURIComponent(org.id)}`} className={`mt-6 ${buttonClass.primary}`}>
          Open {org.name}
        </Link>
      </section>
    );
  }

  if (!token) {
    return (
      <section aria-labelledby="accept-heading" className="max-w-xl rounded-lg border border-border bg-card p-6 sm:p-8">
        <h1 id="accept-heading" className="font-heading text-2xl font-semibold tracking-tight">
          Invitation link incomplete
        </h1>
        <p className="mt-2 leading-7 text-muted-foreground">
          Open the full link from your invitation. If it still doesn&apos;t work, ask the person who invited you for a new one.
        </p>
        <Link href="/" className={`mt-6 ${buttonClass.secondary}`}>
          Go to your organizations
        </Link>
      </section>
    );
  }

  return (
    <section aria-labelledby="accept-heading" className="max-w-xl rounded-lg border border-border bg-card p-6 sm:p-8">
      <h1 id="accept-heading" className="font-heading text-2xl font-semibold tracking-tight">
        Join an organization
      </h1>
      <p className="mt-2 leading-7 text-muted-foreground">
        You&apos;ve been invited to an organization on PatchPilot. Invitations work only for the email address they were sent to
        {me?.email ? (
          <>
            ; you&apos;re signed in as <span className="break-all font-medium text-foreground">{me.email}</span>
          </>
        ) : null}
        .
      </p>
      {me && !me.email ? (
        <p className="mt-2 text-sm text-warning">Your account has no verified email address, so the invitation can&apos;t be matched to you.</p>
      ) : null}
      <button type="button" onClick={() => accept.mutate(token)} disabled={accept.isPending} className={`mt-6 ${buttonClass.primary}`}>
        {accept.isPending ? "Joining…" : "Accept invitation"}
      </button>
      {accept.isError ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {actionErrorMessage(accept.error, {
            failed_precondition: unusable,
            already_exists: "You're already a member of this organization.",
          })}
        </p>
      ) : null}
    </section>
  );
}
