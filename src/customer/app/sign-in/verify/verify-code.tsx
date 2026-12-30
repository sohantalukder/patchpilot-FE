"use client";

import { LogoMark } from "@patchpilot/ui/brand";
import { buttonClass } from "@patchpilot/ui/buttons";
import { AuthScreen } from "@patchpilot/ui/sign-in-card";
import { MailCheck } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { signInHref, switchAccountHref } from "../../sign-in-card";

type Status = { email: string; codeExpireTime: string; resendTime: string; resendsLeft: number; attemptsLeft: number };
type Problem = { code?: string; detail?: string };

const api = "/api/v1/auth/email-code";

/** The local path returnTo names, or "/"; anything else could send the browser off-site. */
function safePath(raw: string | null) {
  return raw && raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") ? raw : "/";
}

/**
 * The second step of every sign-in without an authenticator app (founder decision 2026-12-26): the 6-digit code
 * PatchPilot emailed. A right code sets the session and continues where the person was going.
 */
export function VerifyCode({ returnTo: rawReturnTo }: { returnTo: string | null }) {
  const returnTo = safePath(rawReturnTo);
  const [status, setStatus] = useState<Status | null>(null);
  const [ended, setEnded] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(
    () =>
      fetch(api, { cache: "no-store" }).then(async (res) => {
        if (res.status === 401) setEnded(true);
        else if (res.ok) setStatus(await res.json());
      }),
    [],
  );
  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => (clearTimeout(first), clearInterval(t));
  }, [load]);

  async function verify(value: string, event?: FormEvent) {
    event?.preventDefault();
    if (!/^\d{6}$/.test(value)) return setError("Enter the 6 digits from the email.");
    setBusy(true);
    setError(undefined);
    const res = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: value }) });
    if (res.ok) {
      const { returnTo: next } = (await res.json()) as { returnTo: string };
      window.location.assign(safePath(next) === "/" ? returnTo : safePath(next));
      return;
    }
    setBusy(false);
    const p = (await res.json().catch(() => ({}))) as Problem;
    if (res.status === 401) return setEnded(true);
    setError(p.detail ?? "That didn't work. Try again.");
    setCode("");
    input.current?.focus();
  }

  async function resend() {
    setBusy(true);
    setError(undefined);
    setNotice(undefined);
    const res = await fetch(`${api}/resend`, { method: "POST" });
    setBusy(false);
    if (res.status === 401) return setEnded(true);
    if (res.ok) {
      setNotice("A new code is on its way. The old one no longer works.");
      setCode("");
      input.current?.focus();
    } else {
      setError(((await res.json().catch(() => ({}))) as Problem).detail ?? "The code couldn't be sent. Try again.");
    }
    void load();
  }

  if (ended) {
    return (
      <AuthScreen>
        <section aria-labelledby="verify-heading" className="rounded-xl border bg-card p-6 shadow-sm sm:p-8">
          <LogoMark className="size-10" />
          <h1 id="verify-heading" className="mt-5 text-xl font-semibold tracking-tight">This sign-in has ended.</h1>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">The code expired or there were too many tries. Sign in again to get a new one.</p>
          <a href={signInHref(returnTo)} className={`mt-6 w-full ${buttonClass.primary}`}>
            Sign in again
          </a>
        </section>
      </AuthScreen>
    );
  }

  const wait = status ? Math.max(0, Math.ceil((Date.parse(status.resendTime) - now) / 1000)) : 0;
  return (
    <AuthScreen>
      <section aria-labelledby="verify-heading" className="rounded-xl border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex size-10 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <MailCheck aria-hidden className="size-5" />
        </div>
        <h1 id="verify-heading" className="mt-5 text-xl font-semibold tracking-tight">Check your email.</h1>
        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
          We sent a 6-digit code to <span className="font-medium text-foreground">{status?.email ?? "your email"}</span>. Enter it to finish signing in.
        </p>
        <form onSubmit={(e) => verify(code, e)} noValidate className="mt-6 space-y-3">
          <label htmlFor="email-code" className="text-sm font-medium">
            Sign-in code
          </label>
          <input
            ref={input}
            id="email-code"
            name="code"
            autoFocus
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            value={code}
            disabled={busy}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "email-code-error" : undefined}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "").slice(0, 6);
              setCode(v);
              setError(undefined);
              if (v.length === 6) void verify(v);
            }}
            placeholder="000000"
            className="h-14 w-full rounded-lg border bg-background text-center font-mono text-2xl tracking-[0.5em] tabular-nums outline-none placeholder:text-muted-foreground/30 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive"
          />
          {error ? (
            <p id="email-code-error" role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : notice ? (
            <p role="status" className="text-sm text-muted-foreground">
              {notice}
            </p>
          ) : null}
          <button type="submit" disabled={busy || code.length !== 6} className={`w-full ${buttonClass.primary}`}>
            {busy ? "Checking…" : "Continue"}
          </button>
        </form>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm">
          {status && status.resendsLeft > 0 ? (
            <button type="button" onClick={resend} disabled={busy || wait > 0} className="font-medium text-foreground underline-offset-4 hover:underline disabled:text-muted-foreground disabled:no-underline">
              {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
            </button>
          ) : (
            <span className="text-muted-foreground">No more codes; sign in again if you need one.</span>
          )}
          <a href={switchAccountHref(returnTo)} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Use a different account
          </a>
        </div>
      </section>
      <p className="mt-4 px-2 text-center text-xs leading-5 text-muted-foreground">
        Tired of codes? Add an authenticator app in Settings, Security, and sign in with it instead.
      </p>
    </AuthScreen>
  );
}
