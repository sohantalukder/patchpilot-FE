import * as React from "react"

import { cn } from "@patchpilot/ui/lib/utils"

/** A shimmering placeholder block; size it with classes. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" aria-hidden className={cn("shimmer rounded-md", className)} {...props} />
}

export { Skeleton }
