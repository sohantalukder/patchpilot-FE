"use client";

import { useEffect } from "react";

import { buttonClass } from "../controls/buttons";
import { reportBrowserError, type App } from "./report";

/** The body of a segment's error.tsx: says what happened, reports it once, and offers to try again. */
export function ErrorScreen({ app, endpoint, error, retry, requestId }: { app: App; endpoint: string; error: unknown; retry: () => void; requestId?: string }) {
  useEffect(() => reportBrowserError(app, endpoint, error, requestId), [app, endpoint, error, requestId]);
  const digest = typeof error === "object" && error !== null && "digest" in error ? String((error as { digest: unknown }).digest) : "";
  return (
    <div role="alert" className="mx-auto mt-24 max-w-md space-y-3 text-center">
      <h1 className="text-xl font-semibold tracking-tight">This page hit a problem.</h1>
      <p className="text-sm text-muted-foreground">We&apos;ve been told about it. Try again; if it keeps happening, contact support{digest ? " and mention the reference below" : ""}.</p>
      {digest ? <p className="font-mono text-xs text-muted-foreground">Reference {digest}</p> : null}
      <button type="button" className={buttonClass.primary} onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}

/** The whole document for global-error.tsx, which replaces the root layout and so brings its own html and body. */
export function GlobalErrorScreen({ app, endpoint, error, retry }: { app: App; endpoint: string; error: unknown; retry: () => void }) {
  useEffect(() => reportBrowserError(app, endpoint, error), [app, endpoint, error]);
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <title>Something went wrong · PatchPilot</title>
        <div role="alert" style={{ maxWidth: "28rem", textAlign: "center", padding: "1rem" }}>
          <h1 style={{ fontSize: "1.25rem" }}>PatchPilot hit a problem.</h1>
          <p style={{ opacity: 0.75 }}>We&apos;ve been told about it. Try again in a moment.</p>
          <button type="button" onClick={() => retry()} style={{ padding: "0.5rem 1rem", borderRadius: "0.375rem", border: "1px solid currentColor", background: "transparent", cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}

/** The body of not-found.tsx. */
export function NotFoundScreen({ home, homeLabel }: { home: string; homeLabel: string }) {
  return (
    <div className="mx-auto mt-24 max-w-md space-y-3 text-center">
      <h1 className="text-xl font-semibold tracking-tight">There&apos;s nothing here.</h1>
      <p className="text-sm text-muted-foreground">The link may be old, or the page moved.</p>
      <a href={home} className={buttonClass.secondary}>
        {homeLabel}
      </a>
    </div>
  );
}
