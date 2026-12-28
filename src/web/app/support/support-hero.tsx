import { delay } from "../motion";

/** Two speech bubbles and an envelope: a question, and an answer that comes back by email. Decorative. */
function Conversation() {
  return (
    <svg viewBox="0 0 360 250" aria-hidden="true" focusable="false" className="h-auto w-full" fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M36 30H214a16 16 0 0 1 16 16V110a16 16 0 0 1-16 16H76L52 146V126H36a16 16 0 0 1-16-16V46a16 16 0 0 1 16-16Z"
        className="fill-white/[0.04] stroke-white/20"
      />
      <rect x="44" y="52" width="132" height="8" rx="4" className="fill-white/30" />
      <rect x="44" y="70" width="166" height="8" rx="4" className="fill-white/15" />
      <rect x="44" y="88" width="104" height="8" rx="4" className="fill-white/15" />

      <rect x="266" y="26" width="64" height="44" rx="6" className="fill-zinc-950 stroke-white/30" />
      <path d="M266 32l32 20 32-20" className="stroke-white/30" />
      <path d="M298 76v34" strokeDasharray="2 6" className="stroke-ring/70" />

      <path
        d="M146 118H324a16 16 0 0 1 16 16V198a16 16 0 0 1-16 16H308V234L284 214H146a16 16 0 0 1-16-16V134a16 16 0 0 1 16-16Z"
        className="fill-zinc-900 stroke-ring/70"
      />
      <circle cx="160" cy="142" r="11" className="fill-success/15 stroke-success" />
      <path d="M155 142l3.5 3.5 6.5-7" className="stroke-success" />
      <rect x="180" y="138" width="110" height="8" rx="4" className="fill-ring/70" />
      <rect x="150" y="166" width="170" height="8" rx="4" className="fill-white/20" />
      <rect x="150" y="184" width="124" height="8" rx="4" className="fill-white/15" />

      <circle cx="246" cy="18" r="2" className="fill-white/30" />
      <circle cx="24" cy="196" r="3" className="fill-ring/50" />
      <circle cx="96" cy="222" r="2" className="fill-white/20" />
    </svg>
  );
}

/** The first viewport: a dark band, as on the home page, with the page's only h1 and the conversation illustration. */
export function SupportHero() {
  return (
    <section aria-labelledby="support-heading" className="relative isolate overflow-hidden border-b border-white/10 bg-zinc-950 text-zinc-50">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.06)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_70%_40%,#000_40%,transparent_100%)]"
      />
      <div aria-hidden className="absolute top-[-14rem] right-[-10rem] -z-10 h-[32rem] w-[48rem] max-w-[200vw] rounded-full bg-[radial-gradient(closest-side,rgb(242_84_27/0.22),rgb(242_84_27/0.06)_55%,transparent)]" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1fr)_24rem] lg:py-24">
        <div>
          <h1 id="support-heading" className="fade-up text-4xl font-semibold tracking-tight text-balance text-white sm:text-5xl lg:text-6xl">
            How can we help?
          </h1>
          <p style={delay(80)} className="fade-up mt-6 max-w-xl text-lg leading-8 text-pretty text-zinc-400">
            Customers get help through tickets in the console. Anyone else can write to us from this page. Most answers are already in the docs.
          </p>
        </div>
        <div style={delay(160)} className="fade-up mx-auto w-full max-w-xs sm:max-w-sm lg:max-w-none">
          <Conversation />
        </div>
      </div>
    </section>
  );
}
