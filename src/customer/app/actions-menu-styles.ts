/** Shared look of the compact three-dot menus on organizations and apps. */
export const actionsMenu = {
  trigger:
    "inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-accent data-[state=open]:text-foreground",
  content: "w-auto min-w-36 rounded-lg p-1 shadow-lg",
  item: "gap-2 rounded-md px-2 py-1 text-[13px] [&_svg:not([class*='size-'])]:size-3.5",
  separator: "my-1",
};
