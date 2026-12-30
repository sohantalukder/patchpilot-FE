import { SectionHeading } from "./section-heading";

const steps = [
  { title: "Sign the bundle", body: "The CLI uploads your Hermes bundle and changed assets and signs them with your content key." },
  { title: "Deploy to a channel", body: "Choose staging or production in the console. Protected channels wait for a teammate to approve." },
  { title: "Sign each rollout step", body: "Every step, from the first few percent to everyone, is signed with your deployment key." },
  { title: "Devices verify, then switch", body: "The app checks both signatures, activates the update on next launch, and returns to its last good bundle if it fails." },
];

const commands = [
  { comment: "Build the Hermes bundle and its assets", cmd: "patchpilot bundle --platform android" },
  { comment: "Sign and upload an update with your content key", cmd: "patchpilot update create --platform android --bundle build/patchpilot/android/bundle/index.android.bundle --assets build/patchpilot/android/assets --key content.pem" },
  { comment: "Prepare and sign the next rollout step with your deployment key", cmd: "patchpilot deploy step <deployment id> --percent 25 --key deploy.pem" },
];

/** How an update gets from your machine to a device: numbered steps beside the CLI commands that do it. */
export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-it-works-heading" className="scroll-mt-20 border-t py-20 lg:py-28">
      <SectionHeading
        id="how-it-works"
        title="A signed bundle plus a signed rollout."
        lead="You hold both keys; PatchPilot moves the bytes. Anything that touches a key happens in the CLI, never in the browser."
      />
      <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ol className="space-y-8">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border bg-background text-sm font-medium shadow-xs">
                {i + 1}
              </span>
              <div>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="mt-1 leading-7 text-muted-foreground text-pretty">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="min-w-0 self-start overflow-hidden rounded-xl border bg-zinc-950 text-zinc-100 shadow-xl dark:bg-zinc-900">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
            <span aria-hidden className="size-2.5 rounded-full bg-white/20" />
            <span aria-hidden className="size-2.5 rounded-full bg-white/20" />
            <span aria-hidden className="size-2.5 rounded-full bg-white/20" />
            <span className="ml-3 text-xs text-zinc-400">Terminal</span>
          </div>
          <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-6">
            {commands.map((c, i) => (
              <span key={c.cmd} className="block">
                {i > 0 ? "\n" : ""}
                <span className="text-zinc-400"># {c.comment}</span>
                {"\n"}
                <span className="text-emerald-400">$</span> {c.cmd}
              </span>
            ))}
          </pre>
        </div>
      </div>
    </section>
  );
}
