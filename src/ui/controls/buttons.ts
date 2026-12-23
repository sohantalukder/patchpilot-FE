const base =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md px-4 text-sm font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60";

/** Class names for the console's buttons and button-styled links. */
export const buttonClass = {
  primary: `${base} bg-primary text-on-primary hover:opacity-90`,
  secondary: `${base} border border-border hover:bg-muted`,
  danger: `${base} border border-destructive text-destructive hover:bg-muted`,
};
