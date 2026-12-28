"use client";

import {
  Apple,
  BatteryFull,
  Carrot,
  Check,
  ChevronDown,
  Croissant,
  Heart,
  House,
  LoaderCircle,
  MapPin,
  Milk,
  Pause,
  Play,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Signal,
  Terminal,
  User,
  Wifi,
} from "lucide-react";
import { type CSSProperties, type ReactNode, useState } from "react";

const at = (s: number) => ({ "--at": `${s}s` }) as CSSProperties;

const checks = ["Content key signature", "Rollout step signature", "Every file matches its SHA-256"];

const products = [
  { Icon: Apple, name: "Honeycrisp apples", price: "$3.20", tint: "bg-rose-500/12 text-rose-500" },
  { Icon: Milk, name: "Oat milk, 1 L", price: "$2.80", tint: "bg-sky-500/12 text-sky-500" },
  { Icon: Croissant, name: "Butter croissant", price: "$1.90", tint: "bg-amber-500/14 text-amber-600" },
  { Icon: Carrot, name: "Baby carrots", price: "$1.40", tint: "bg-orange-500/12 text-orange-500" },
];

function Stage({ start, last = false, children }: { start: number; last?: boolean; children: ReactNode }) {
  return (
    <div className={`scn-stage absolute inset-x-0 bottom-0 ${last ? "scn-last" : ""}`} style={at(start)}>
      <div className="rounded-[22px] border bg-card/95 p-4 shadow-xl shadow-black/15 backdrop-blur">{children}</div>
    </div>
  );
}

/**
 * A made-up grocery app drawn at a real iPhone's size in points (393 x 852) with iOS type sizes, so the parent can
 * scale the whole screen down as one piece and keep a real phone's proportions.
 */
function AppScreen() {
  return (
    <div className="relative h-[852px] w-[393px] bg-background text-foreground">
      <div className="flex h-[54px] items-center justify-between px-8 pt-1.5 text-[17px] font-semibold">
        <span className="w-[54px] text-center">9:41</span>
        <span className="flex items-center gap-1.5">
          <Signal className="size-[18px]" strokeWidth={2.5} />
          <Wifi className="size-[18px]" strokeWidth={2.5} />
          <BatteryFull className="size-6" strokeWidth={1.75} />
        </span>
      </div>
      <span className="absolute top-[11px] left-1/2 h-[37px] w-[126px] -translate-x-1/2 rounded-full bg-black" />

      <div className="px-5 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] text-muted-foreground">Deliver to</p>
            <p className="flex items-center gap-1 text-[17px] font-semibold">
              <MapPin className="size-[18px] text-brand" /> Home, 12 Elm St <ChevronDown className="size-4 text-muted-foreground" />
            </p>
          </div>
          <span className="grid size-10 place-items-center rounded-full bg-muted">
            <User className="size-5 text-muted-foreground" />
          </span>
        </div>

        <div className="mt-4 flex h-11 items-center gap-2 rounded-xl bg-muted px-3.5 text-[17px] text-muted-foreground">
          <Search className="size-[18px]" /> Search groceries
        </div>

        <div className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-orange-700 p-5 text-white">
          <span className="absolute -top-8 -right-8 size-32 rounded-full bg-white/15" />
          <span className="absolute -right-3 -bottom-14 size-28 rounded-full bg-white/10" />
          <p className="text-[13px] font-medium text-white/80">This week</p>
          <p className="mt-1 max-w-[15rem] text-[22px] leading-7 font-bold">Free delivery on orders over $20</p>
          <span className="mt-3.5 inline-block rounded-full bg-white px-4 py-2 text-[15px] font-semibold text-zinc-900">Shop now</span>
        </div>

        <div className="mt-6 flex items-baseline justify-between">
          <p className="text-[20px] font-bold">Order again</p>
          <span className="relative h-5 w-40 text-right font-mono text-[13px]">
            <span className="scn-first absolute inset-0 text-muted-foreground">store build 1.4.0</span>
            <span className="scn-stage scn-last absolute inset-0 inline-flex items-center justify-end gap-1.5 text-success" style={at(9)}>
              <span className="size-2 rounded-full bg-success" />
              update 8c21e0
            </span>
          </span>
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-3">
          {products.map(({ Icon, name, price, tint }) => (
            <li key={name} className="rounded-2xl border bg-card p-2.5">
              <span className={`relative grid h-24 place-items-center rounded-xl ${tint}`}>
                <Icon className="size-10" strokeWidth={1.5} />
                <Heart className="absolute top-2.5 right-2.5 size-[18px] text-muted-foreground" />
              </span>
              <p className="mt-2 truncate text-[15px] font-medium">{name}</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-[15px] font-semibold tabular-nums">{price}</span>
                <span className="grid size-7 place-items-center rounded-full bg-foreground text-background">
                  <Plus className="size-4" strokeWidth={3} />
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="absolute inset-x-4 bottom-[99px] h-[200px]">
        <Stage start={0}>
          <div className="flex items-center gap-3">
            <LoaderCircle className="scn-spin size-5 text-muted-foreground" />
            <div>
              <p className="text-[15px] font-semibold">Checking for updates</p>
              <p className="text-[13px] text-muted-foreground">production channel</p>
            </div>
          </div>
        </Stage>
        <Stage start={3}>
          <p className="text-[15px] font-semibold">Downloading update 8c21e0</p>
          <p className="text-[13px] text-muted-foreground">Bundle and 14 changed assets</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
            <div className="scn-fill h-full rounded-full bg-brand" style={at(3)} />
          </div>
        </Stage>
        <Stage start={6}>
          <p className="text-[15px] font-semibold">Verifying</p>
          <ul className="mt-2.5 space-y-2">
            {checks.map((c, i) => (
              <li key={c} className="flex items-center gap-2.5 text-[14px]">
                <span className="scn-tick grid size-5 place-items-center rounded-full bg-success-soft text-success" style={at(6.3 + i * 0.5)}>
                  <Check className="size-3" strokeWidth={3.5} />
                </span>
                {c}
              </li>
            ))}
          </ul>
        </Stage>
        <Stage start={9} last>
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-success-soft text-success">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <p className="text-[15px] font-semibold">Update verified</p>
              <p className="text-[13px] leading-[18px] text-muted-foreground">Both signatures checked. It runs on the next launch, and the app goes back if it fails.</p>
            </div>
          </div>
        </Stage>
      </div>

      <nav className="absolute inset-x-0 bottom-0 h-[83px] border-t bg-background/95 px-6 pt-2 backdrop-blur">
        <ul className="flex justify-around text-[10px] font-medium text-muted-foreground">
          {[
            [House, "Home", true],
            [Search, "Search", false],
            [ShoppingBag, "Cart", false],
            [User, "Account", false],
          ].map(([Icon, label, on]) => {
            const I = Icon as typeof House;
            return (
              <li key={label as string} className={`relative flex w-16 flex-col items-center gap-1 ${on ? "text-brand" : ""}`}>
                <I className="size-6" strokeWidth={on ? 2.25 : 1.75} />
                {label as string}
                {label === "Cart" ? (
                  <span className="absolute -top-1 right-3 grid size-[18px] place-items-center rounded-full bg-brand text-[11px] font-bold text-white">2</span>
                ) : null}
              </li>
            );
          })}
        </ul>
        <span className="absolute bottom-2 left-1/2 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-foreground" />
      </nav>
    </div>
  );
}

/**
 * The hero's picture of one update reaching a phone running a made-up grocery app: check, download, verify both
 * signatures, ready. A 12 second CSS loop that only runs when the visitor allows motion, with a pause button
 * (WCAG 2.2.2); without motion it shows the verified end state. The drawing is decorative, so the figure is described
 * by its caption.
 */
export function UpdateScenario() {
  const [paused, setPaused] = useState(false);
  return (
    <figure className="relative mx-auto w-full max-w-md">
      <div aria-hidden data-paused={paused || undefined} className="scn relative mx-auto w-fit select-none xl:ml-0">
        <div className="relative rounded-[50px] bg-gradient-to-b from-zinc-500 via-zinc-800 to-zinc-500 p-[2px] shadow-[0_40px_80px_-20px_rgb(0_0_0/0.8)]">
          <span className="absolute top-[6.5rem] -left-[3px] h-7 w-[3px] rounded-l-sm bg-zinc-600" />
          <span className="absolute top-[9.5rem] -left-[3px] h-12 w-[3px] rounded-l-sm bg-zinc-600" />
          <span className="absolute top-[13.5rem] -left-[3px] h-12 w-[3px] rounded-l-sm bg-zinc-600" />
          <span className="absolute top-[11rem] -right-[3px] h-[4.5rem] w-[3px] rounded-r-sm bg-zinc-600" />
          <div className="rounded-[48px] bg-black p-[7px] ring-1 ring-white/10">
            <div className="h-[585px] w-[270px] overflow-hidden rounded-[41px] sm:h-[650px] sm:w-[300px]">
              <div className="origin-top-left scale-[0.687] sm:scale-[0.7634]">
                <AppScreen />
              </div>
            </div>
          </div>
        </div>

        <div className="absolute top-24 -right-[11.5rem] hidden w-48 rounded-xl border border-white/10 bg-zinc-900/90 p-3 font-mono text-[11px] leading-5 text-zinc-300 shadow-2xl shadow-black/50 backdrop-blur-md xl:block">
          <p className="flex items-center gap-1.5 text-zinc-500">
            <Terminal className="size-3" /> your machine
          </p>
          <p className="mt-1.5 text-zinc-100">
            <span className="text-brand-text">$</span> patchpilot deploy step 3f9a1c --percent 25
          </p>
          <p className="text-emerald-400">✓ signed with your deployment key</p>
        </div>

        <div className="absolute -right-[11.5rem] bottom-36 hidden w-48 rounded-xl border border-white/10 bg-zinc-900/90 p-3 text-xs text-zinc-300 shadow-2xl shadow-black/50 backdrop-blur-md xl:block">
          <div className="flex items-center justify-between">
            <span className="font-medium text-zinc-100">Rollout</span>
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <span className="size-1.5 rounded-full bg-emerald-400" /> Live
            </span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-white/10">
            <div className="h-full w-1/4 rounded-full bg-brand" />
          </div>
          <p className="mt-1.5 text-[11px] text-zinc-400">25% of installations · production</p>
        </div>
      </div>
      <figcaption className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center text-xs text-zinc-400">
        <span>Illustration: an update reaching one device in an example app.</span>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play animation" : "Pause animation"}
          className="scn-toggle inline-flex h-7 items-center gap-1.5 rounded-md border border-white/15 px-2.5 text-zinc-300 hover:bg-white/10 hover:text-white"
        >
          {paused ? <Play aria-hidden className="size-3" /> : <Pause aria-hidden className="size-3" />}
          {paused ? "Play" : "Pause"}
        </button>
      </figcaption>
    </figure>
  );
}
