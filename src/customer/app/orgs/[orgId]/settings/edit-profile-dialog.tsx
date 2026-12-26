"use client";

import { rpcCode } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { Dialog, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@patchpilot/ui/components/dialog";
import { Skeleton } from "@patchpilot/ui/components/skeleton";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { meKey, useEndSessionOnUnauthenticated } from "../../../session";
import { signInHref } from "../../../sign-in-card";

const profileKey = ["me", "profile"] as const;

/**
 * Edits your name and username in place. The sign-in provider holds them; PatchPilot reads and saves them with
 * your session (ADR-0003 3d). If the provider has signed you out since, it asks you to sign in again.
 */
export function EditProfileDialog({ onClose }: { onClose: () => void }) {
  const client = useQueryClient();
  const profile = useQuery({ queryKey: profileKey, queryFn: () => api.session.getProfile({}), gcTime: 0, retry: false });
  const save = useMutation({
    mutationFn: (p: { firstName: string; lastName: string; username: string }) => api.session.updateProfile({ profile: p }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: meKey });
      onClose();
    },
  });
  useEndSessionOnUnauthenticated(profile.error ?? save.error);
  const signedOut = rpcCode(profile.error) === "failed_precondition" || rpcCode(save.error) === "failed_precondition";

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogPortal>
        <DialogOverlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
        <DialogContent className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 space-y-5 overflow-y-auto rounded-xl border bg-popover p-6 text-popover-foreground shadow-lg">
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">Edit profile</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">How teammates see you, in every organization.</DialogDescription>
          </div>
          {signedOut ? (
            <SignInAgain onClose={onClose} />
          ) : profile.isPending ? (
            <div aria-busy className="space-y-4" aria-label="Loading your profile">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : profile.isError ? (
            <div className="space-y-4">
              <p role="alert" className="text-sm text-destructive">
                {actionErrorMessage(profile.error, { other: "We couldn't load your profile. Try again." })}
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" className={buttonClass.secondary} onClick={onClose}>
                  Close
                </button>
                <button type="button" className={buttonClass.primary} onClick={() => void profile.refetch()}>
                  Try again
                </button>
              </div>
            </div>
          ) : (
            <ProfileForm
              initial={{ firstName: profile.data?.firstName ?? "", lastName: profile.data?.lastName ?? "", username: profile.data?.username ?? "" }}
              saving={save.isPending}
              error={save.isError && !signedOut ? actionErrorMessage(save.error, { other: "We couldn't save your profile. Try again." }) : undefined}
              onSave={(p) => save.mutate(p)}
              onCancel={onClose}
            />
          )}
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}

type Fields = { firstName: string; lastName: string; username: string };

function ProfileForm({ initial, saving, error, onSave, onCancel }: { initial: Fields; saving: boolean; error?: string; onSave: (p: Fields) => void; onCancel: () => void }) {
  const [form, setForm] = useState(initial);
  const [usernameError, setUsernameError] = useState<string>();
  const changed = form.firstName !== initial.firstName || form.lastName !== initial.lastName || form.username !== initial.username;
  const set = (k: keyof Fields) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  function submit(event: FormEvent) {
    event.preventDefault();
    const problem = form.username.trim() ? undefined : "Enter a username.";
    setUsernameError(problem);
    if (!problem) onSave({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), username: form.username.trim() });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="First name" name="given-name" autoComplete="given-name" maxLength={255} value={form.firstName} onChange={set("firstName")} />
        <TextField label="Last name" name="family-name" autoComplete="family-name" maxLength={255} value={form.lastName} onChange={set("lastName")} />
      </div>
      <TextField
        label="Username"
        name="username"
        autoComplete="username"
        spellCheck={false}
        maxLength={255}
        value={form.username}
        onChange={set("username")}
        hint="You can sign in with it instead of your email."
        error={usernameError}
      />
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" className={buttonClass.secondary} onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className={buttonClass.primary} disabled={saving || !changed}>
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}

function SignInAgain({ onClose }: { onClose: () => void }) {
  return (
    <div className="space-y-4">
      <p className="text-sm">
        Your sign-in provider has signed you out since you came in, so it can&apos;t confirm this change. Sign in again, then edit your
        profile.
      </p>
      <div className="flex justify-end gap-2">
        <button type="button" className={buttonClass.secondary} onClick={onClose}>
          Not now
        </button>
        <a href={signInHref(window.location.pathname)} className={buttonClass.primary}>
          Sign in again
        </a>
      </div>
    </div>
  );
}
