import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** A card of setting rows, one setting each. */
export function SettingList({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-border overflow-hidden rounded-xl border bg-card shadow-xs">{children}</div>;
}

/** One setting: an icon, what it is and its state, one line on what it means, and what you can do about it. */
export function SettingRow({ icon: Icon, title, status, children, action }: {
  icon: LucideIcon;
  title: ReactNode;
  status?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      <div className="flex min-w-0 flex-1 gap-4">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 space-y-1">
          <h3 className="flex flex-wrap items-center gap-2 text-sm font-medium">
            {title}
            {status}
          </h3>
          {children ? <div className="text-sm text-muted-foreground">{children}</div> : null}
        </div>
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-2 pl-13 sm:pl-0">{action}</div> : null}
    </div>
  );
}
