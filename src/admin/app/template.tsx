import type { ReactNode } from "react";

/** Re-mounts on every navigation, so each page eases in; reduced motion turns it off globally. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="animate-enter">{children}</div>;
}
