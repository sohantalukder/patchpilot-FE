import { buttonVariants } from "@patchpilot/ui/components/button";
import { Activity, ArrowRight, KeyRound, Undo2 } from "lucide-react";

import { signUpUrl } from "./console-url";
import { delay } from "./motion";
import { UpdateScenario } from "./update-scenario";

const platforms = ["Bare React Native", "Flutter", "Android · Kotlin", "iOS · Swift", "Kotlin Multiplatform"];

/**
 * First viewport, dark in both themes: the promise, the two ways in and the supported platforms on the left, an
 * update reaching a phone on the right. The console illustration rises out of the band below it.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="relative isolate overflow-hidden bg-zinc-950 text-zinc-50">
      <div aria-hidden className="absolute top-[-14rem] right-[-10rem] -z-10 h-[40rem] w-[52rem] max-w-[200vw] rounded-full bg-[radial-gradient(closest-side,rgb(242_84_27/0.22),rgb(242_84_27/0.06)_55%,transparent)]" />
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-14 pb-40 sm:px-6 sm:pt-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10 lg:pt-24 lg:pb-52">
        <div>
          <h1 id="hero-heading" className="fade-up text-[2.6rem] leading-[1.08] font-semibold tracking-[-0.025em] text-balance text-white sm:text-6xl lg:text-[3.6rem]">
            Signed updates and app monitoring for React Native, Flutter and native apps
          </h1>
          <p style={delay(100)} className="fade-up mt-7 max-w-xl text-lg leading-8 text-pretty text-zinc-400">
            Ship fixes between store releases. New JavaScript and assets for bare React Native; signed config, flags and
            resources for Flutter, Kotlin, Swift and Kotlin Multiplatform. You sign every update and every rollout step on your machine,
            and devices check the signatures before they use anything. Then watch what happens on devices: errors, crashes, logs and
            performance, grouped into issues with readable stack traces.
          </p>
          <div style={delay(180)} className="fade-up mt-9 flex flex-wrap items-center gap-3">
            <a href={signUpUrl} className={buttonVariants({ size: "lg", className: "h-11 bg-white px-6 text-zinc-950 hover:bg-zinc-200" })}>
              Create an account
              <ArrowRight aria-hidden />
            </a>
            <a
              href="/docs"
              className={buttonVariants({ size: "lg", variant: "outline", className: "h-11 border-white/20 bg-transparent px-6 text-zinc-50 hover:bg-white/10 hover:text-white dark:bg-transparent" })}
            >
              Read the docs
            </a>
          </div>
          <ul style={delay(260)} className="fade-up mt-10 grid max-w-xl gap-3 text-sm text-zinc-400 sm:grid-cols-2">
            <li className="flex items-start gap-2">
              <KeyRound aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-text" />
              PatchPilot holds no signing key and can&apos;t publish on its own.
            </li>
            <li className="flex items-start gap-2">
              <Undo2 aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-text" />
              An update that fails to start goes back to the last good bundle.
            </li>
            <li className="flex items-start gap-2 sm:col-span-2">
              <Activity aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-text" />
              A crash-free rate that drops can pause the rollout by itself.
            </li>
          </ul>
          <div style={delay(320)} className="fade-up mt-8 flex max-w-xl flex-wrap items-center gap-2 border-t border-white/10 pt-6 text-sm">
            <ul className="contents">
              {platforms.map((name) => (
                <li key={name} className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-zinc-300">
                  {name}
                </li>
              ))}
            </ul>
            <a href="#platforms" className="ml-1 text-brand-text underline decoration-brand-text/40 underline-offset-4 hover:decoration-brand-text">
              What each platform gets
            </a>
          </div>
        </div>
        <div style={delay(200)} className="fade-up">
          <UpdateScenario />
        </div>
      </div>
    </section>
  );
}
