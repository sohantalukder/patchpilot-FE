import { buttonVariants } from "@patchpilot/ui/components/button";
import { ArrowRight, KeyRound } from "lucide-react";

import { signUpUrl } from "./console-url";
import { delay } from "./motion";
import { ProductPreview } from "./product-preview";

/** First viewport: a dark band with the pill, headline, CTAs and the console illustration. Dark in both themes. */
export function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="relative isolate overflow-hidden bg-zinc-950 text-zinc-50">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.06)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,#000_55%,transparent_100%)]"
      />
      <div aria-hidden className="absolute top-[-18rem] left-1/2 -z-10 h-[36rem] w-[64rem] max-w-[200vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(242_84_27/0.26),rgb(242_84_27/0.07)_55%,transparent)]" />
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-16 sm:px-6 sm:pt-24 sm:pb-24 lg:pt-28">
        <div className="mx-auto max-w-4xl text-center">
          <p className="fade-up shimmer relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm text-zinc-300">
            <span aria-hidden className="size-1.5 rounded-full bg-amber-400" />
            Customer-held signing keys
          </p>
          <h1
            id="hero-heading"
            style={delay(80)}
            className="fade-up mt-7 text-5xl font-semibold tracking-tight text-balance text-white sm:text-6xl lg:text-7xl"
          >
            Signed over&#8209;the&#8209;air updates for bare React Native apps.
          </h1>
          <p style={delay(160)} className="fade-up mx-auto mt-7 max-w-2xl text-lg leading-8 text-pretty text-zinc-400 sm:text-xl">
            Sign every update with a key that never leaves your machine, and every rollout step with a second one. Devices check both before
            they switch, and go back to the store build when something fails.
          </p>
          <div style={delay(240)} className="fade-up mt-10 flex flex-wrap items-center justify-center gap-3">
            <a href={signUpUrl} className={buttonVariants({ size: "lg", className: "h-11 bg-white px-6 text-zinc-950 hover:bg-zinc-200" })}>
              Create an account
              <ArrowRight aria-hidden />
            </a>
            <a
              href="/docs/quickstart"
              className={buttonVariants({ size: "lg", variant: "outline", className: "h-11 border-white/20 bg-transparent px-6 text-zinc-50 hover:bg-white/10 hover:text-white dark:bg-transparent" })}
            >
              Read the quickstart
            </a>
          </div>
          <p style={delay(320)} className="fade-up mx-auto mt-7 flex max-w-md items-start justify-center gap-2 text-left text-sm text-zinc-400 sm:items-center">
            <KeyRound aria-hidden className="mt-0.5 size-4 shrink-0 sm:mt-0" />
            PatchPilot holds no signing key and cannot publish an update on its own.
          </p>
        </div>
        <div style={delay(420)} className="fade-up mt-16 sm:mt-20">
          <ProductPreview />
        </div>
      </div>
    </section>
  );
}
