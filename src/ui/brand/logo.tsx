import { cn } from "../lib/utils";

/**
 * The PatchPilot mark: two chevrons rising on a signal-orange tile, a staged rollout climbing step by step.
 * The lower chevron is dimmed (the step already taken); the upper one is the next.
 */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("shrink-0", className)}>
      <rect width="32" height="32" rx="8" fill="var(--color-brand, #f2541b)" />
      <path d="M9.5 22.5 16 16l6.5 6.5" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.5 15.5 16 9l6.5 6.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Mark plus wordmark. */
export function Logo({ wordmarkClassName = "" }: { wordmarkClassName?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span className={cn("text-[15px] font-semibold tracking-tight", wordmarkClassName)}>PatchPilot</span>
    </span>
  );
}
