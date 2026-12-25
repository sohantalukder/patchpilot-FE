"use client";

import { useSyncExternalStore } from "react";

import { SessionGate } from "../../session-gate";
import { AcceptInvitation } from "./accept-invitation";
import { forgetInvitationToken, takeInvitationToken } from "./invitation-token";

function sessionStorageOrUndefined() {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

let captured: string | null | undefined;

/** Reads the token once per page load; taking it rewrites the URL, so it must not run on every render. */
function snapshot() {
  if (captured === undefined) {
    captured = takeInvitationToken({ location: window.location, history: window.history, storage: sessionStorageOrUndefined() });
  }
  return captured;
}

function spend() {
  captured = null;
  forgetInvitationToken(sessionStorageOrUndefined());
}

const noSubscription = () => () => {};

/** Takes the token off the URL before anything else (including a sign-in redirect) can leak it, then gates on the session. */
export function AcceptInvitationPage() {
  const token = useSyncExternalStore(noSubscription, snapshot, () => undefined);
  if (token === undefined) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Reading your invitation…
      </p>
    );
  }
  return (
    <SessionGate returnTo="/invitations/accept">
      <AcceptInvitation token={token} onSpent={spend} />
    </SessionGate>
  );
}
