import { beforeEach, describe, expect, it, vi } from "vitest";

import { forgetInvitationToken, takeInvitationToken } from "./invitation-token";

const token = "A".repeat(43);

function env(hash: string) {
  const history = { replaceState: vi.fn() };
  return { location: { hash, pathname: "/invitations/accept", search: "" }, history, storage: window.sessionStorage };
}

beforeEach(() => window.sessionStorage.clear());

describe("takeInvitationToken", () => {
  it("moves the token from the fragment into session storage and strips it from the URL", () => {
    const e = env(`#token=${token}`);
    expect(takeInvitationToken(e)).toBe(token);
    expect(e.history.replaceState).toHaveBeenCalledWith(null, "", "/invitations/accept");
    expect(takeInvitationToken(env(""))).toBe(token);
  });

  it("rejects values that are not token-shaped, and still strips them", () => {
    const e = env("#token=<script>");
    expect(takeInvitationToken(e)).toBeNull();
    expect(e.history.replaceState).toHaveBeenCalled();
    expect(takeInvitationToken(env(""))).toBeNull();
  });

  it("returns null with no token anywhere, and forgets on request", () => {
    expect(takeInvitationToken(env(""))).toBeNull();
    takeInvitationToken(env(`#token=${token}`));
    forgetInvitationToken(window.sessionStorage);
    expect(takeInvitationToken(env(""))).toBeNull();
  });

  it("still works for this page view when storage is unavailable", () => {
    const broken = { ...env(`#token=${token}`), storage: undefined };
    expect(takeInvitationToken(broken)).toBe(token);
  });
});
