import { Logo } from "@patchpilot/ui/brand";
import { Check, ShieldCheck } from "lucide-react";

const steps = [
  { pct: 5, note: "Signed", tone: "text-muted-foreground", bar: "bg-brand" },
  { pct: 25, note: "Current", tone: "text-success font-medium", bar: "bg-brand ring-3 ring-brand/25" },
  { pct: 50, note: "Needs key", tone: "text-warning font-medium", bar: "border border-dashed border-brand" },
];

const facts = ["PatchPilot never holds your signing keys", "Every rollout step is signed by your team", "A failed update falls back on the device"];

/**
 * The brand panel beside the console's sign-in: a picture of a signed rollout and a device that verified it, then
 * the promise and three facts. The sign-in provider's own pages (the Keycloak theme in patchpilot-BE) draw the same
 * panel, so the two screens read as one flow. The picture is decorative and hidden from assistive tech.
 */
export function SignInAside() {
  return (
    <div className="relative flex h-full flex-col justify-between gap-10 overflow-hidden bg-[radial-gradient(90%_55%_at_80%_30%,color-mix(in_oklab,var(--color-brand)_16%,transparent),transparent_70%),linear-gradient(to_right,color-mix(in_oklab,var(--color-foreground)_5%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklab,var(--color-foreground)_5%,transparent)_1px,transparent_1px)] bg-[size:auto,40px_40px,40px_40px] px-[clamp(2rem,5vw,4.5rem)] pt-10 pb-12">
      <Logo />

      <div aria-hidden className="relative mx-auto w-full max-w-[440px] pb-14 select-none">
        <div className="overflow-hidden rounded-[14px] border bg-background shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45)]">
          <div className="flex items-center gap-1.5 border-b bg-card px-3.5 py-2.5">
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-border" />
            <span className="ml-2 text-xs text-muted-foreground">Deployment 3f9a1c</span>
          </div>
          <div className="grid gap-4 p-[18px]">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-semibold">production · Android</span>
              <span className="rounded-md bg-success-soft px-2 py-0.5 text-xs font-medium text-success">Active</span>
            </div>
            <div className="grid gap-2.5">
              {steps.map((s) => (
                <div key={s.pct} className="grid grid-cols-[2.5rem_1fr_4.5rem] items-center gap-3 text-[12.5px]">
                  <span className="font-mono">{s.pct}%</span>
                  <span className="relative h-1.5 rounded-full bg-border">
                    <span className={`absolute inset-y-0 left-0 rounded-full ${s.bar}`} style={{ width: `${s.pct}%` }} />
                  </span>
                  <span className={`text-xs ${s.tone}`}>{s.note}</span>
                </div>
              ))}
            </div>
            <p className="truncate rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-xs text-zinc-200">
              <span className="text-brand-text">$</span> patchpilot deploy sign 3f9a1c --key deploy.pem
            </p>
          </div>
        </div>
        <div className="absolute -right-5 bottom-0 flex items-center gap-3 rounded-[14px] border bg-card py-3 pr-4 pl-3 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.5)]">
          <span className="grid size-9 place-items-center rounded-[10px] bg-success-soft text-success">
            <ShieldCheck className="size-5" />
          </span>
          <span>
            <span className="block text-[13.5px] font-semibold">Update verified</span>
            <span className="block text-[12.5px] text-muted-foreground">Both signatures checked on the device</span>
          </span>
        </div>
      </div>

      <div className="max-w-[30rem]">
        <p className="font-heading text-[clamp(1.625rem,2.4vw,2rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-balance">
          Ship the fix today. Keep the keys on your machine.
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">Signed code updates for React Native apps. Signed config, flags and resources, and store releases, for every app.</p>
        <ul className="mt-5 grid gap-2.5 text-sm">
          {facts.map((f) => (
            <li key={f} className="flex items-start gap-2.5">
              <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-brand/15 text-brand">
                <Check aria-hidden className="size-2.5" strokeWidth={3.5} />
              </span>
              {f}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
