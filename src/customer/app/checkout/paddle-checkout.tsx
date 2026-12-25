"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { backUrl } from "./return-path";

type PaddleEvent = { name?: string };
type PaddleJs = {
  Environment: { set: (env: string) => void };
  Initialize: (opts: { token: string; eventCallback: (e: PaddleEvent) => void }) => void;
};

const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
const environment = process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === "production" ? "production" : "sandbox";
/** Set only when this page is served from another host than the console (a dev tunnel). */
const consoleOrigin = process.env.NEXT_PUBLIC_CONSOLE_ORIGIN ?? "";
/** How long the success message shows before going back to the console. */
const returnDelayMs = 2500;

/**
 * Paddle's default payment link (ADR-0019 §5). Paddle.js opens the checkout for the `_ptxn` transaction on its own;
 * the plan changes only when Paddle's signed webhook reaches the API, never because this page says it's done.
 */
export function PaddleCheckout() {
  const params = useSearchParams();
  const txn = params.get("_ptxn");
  const back = backUrl(params.get("return"), consoleOrigin);
  const [state, setState] = useState<"loading" | "open" | "done" | "closed" | "failed">("loading");

  if (!token) return <Message title="Checkout isn't set up here." body="Paid plans can't be bought on this console yet." back={back} />;
  if (!txn) return <Message title="Nothing to pay here." body="Start from a plan on your organization's Billing page." back={back} />;

  return (
    <>
      <Script
        src="https://cdn.paddle.com/paddle/v2/paddle.js"
        strategy="afterInteractive"
        onError={() => setState("failed")}
        onLoad={() => {
          const paddle = (window as unknown as { Paddle?: PaddleJs }).Paddle;
          if (!paddle) return setState("failed");
          if (environment === "sandbox") paddle.Environment.set("sandbox");
          paddle.Initialize({
            token,
            eventCallback: (e) => {
              if (e.name === "checkout.loaded") setState("open");
              if (e.name === "checkout.completed") {
                setState("done");
                window.setTimeout(() => window.location.assign(back), returnDelayMs);
              }
              if (e.name === "checkout.closed") setState((s) => (s === "done" ? s : "closed"));
            },
          });
        }}
      />
      {state === "done" ? (
        <Message title="Payment received." body="Taking you back to the console. Your plan changes as soon as the payment is confirmed, usually within a minute." back={back} />
      ) : state === "closed" ? (
        <Message title="Checkout closed." body="Nothing was charged. You can pick a plan again from Billing." back={back} />
      ) : state === "failed" ? (
        <Message title="Checkout didn't load." body="Check your connection or content blockers, then try again from Billing." back={back} />
      ) : (
        <p role="status" className="mx-auto mt-24 max-w-md text-center text-sm text-muted-foreground">
          Opening secure checkout…
        </p>
      )}
    </>
  );
}

function Message({ title, body, back }: { title: string; body: string; back: string }) {
  return (
    <div className="mx-auto mt-24 max-w-md space-y-3 text-center">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground">{body}</p>
      <a href={back} className={buttonClass.secondary}>
        Back to the console
      </a>
    </div>
  );
}
