import { cn } from "../lib/utils";

type Props = {
  /** The name whose first letter is shown. */
  name: string;
  /** Circle for people and organizations, rounded square for apps. */
  shape?: "circle" | "square";
  /** Size and text size, e.g. "size-8 text-sm". */
  className?: string;
};

/** Decorative first-letter avatar; the name itself is always shown beside it. */
export function Initial({ name, shape = "circle", className = "size-8 text-sm" }: Props) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center bg-muted font-semibold text-muted-foreground ring-1 ring-border ring-inset",
        shape === "circle" ? "rounded-full" : "rounded-lg",
        className,
      )}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
