import type { ApiStatusState } from "./state";

/** Decorative icon; the status text next to it carries the meaning. */
export function StatusIcon({ state }: { state: ApiStatusState }) {
  const common = { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, "aria-hidden": true } as const;
  switch (state) {
    case "ready":
      return (
        <svg {...common}>
          <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "not_ready":
      return (
        <svg {...common}>
          <path d="M8 4.5v4M8 11.5h.01" strokeLinecap="round" />
          <circle cx="8" cy="8" r="6.5" />
        </svg>
      );
    case "unreachable":
      return (
        <svg {...common}>
          <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" strokeLinecap="round" />
        </svg>
      );
    case "checking":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.5" strokeDasharray="4 3" />
        </svg>
      );
  }
}
