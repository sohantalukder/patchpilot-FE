const key = "pp_invitation_token";
const shape = /^[A-Za-z0-9_-]{40,64}$/;

type Env = { location: Pick<Location, "hash" | "pathname" | "search">; history: Pick<History, "replaceState">; storage: Storage | undefined };

/**
 * Reads the invitation token from the URL fragment (`#token=…`), removes it
 * from the address bar and history, and keeps it in this tab's sessionStorage
 * so it survives the sign-in round trip. Returns the token, or null when there
 * is none or it isn't token-shaped.
 */
export function takeInvitationToken({ location, history, storage }: Env): string | null {
  const fromUrl = new URLSearchParams(location.hash.slice(1)).get("token");
  if (fromUrl !== null) {
    history.replaceState(null, "", location.pathname + location.search);
    if (!shape.test(fromUrl)) return null;
    try {
      storage?.setItem(key, fromUrl);
    } catch {
      /* storage unavailable: the token still works for this page view */
    }
    return fromUrl;
  }
  try {
    const kept = storage?.getItem(key) ?? null;
    return kept && shape.test(kept) ? kept : null;
  } catch {
    return null;
  }
}

/** Drops the kept token once it has been used or can't be used. */
export function forgetInvitationToken(storage: Storage | undefined) {
  try {
    storage?.removeItem(key);
  } catch {
    /* storage unavailable: nothing was kept */
  }
}
