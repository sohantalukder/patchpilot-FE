import { buttonVariants } from "../components/button";

/** Class names for the console's buttons and button-styled links, from the shadcn button variants. */
export const buttonClass = {
  primary: buttonVariants(),
  secondary: buttonVariants({ variant: "outline" }),
  danger: buttonVariants({ variant: "destructive-outline" }),
};
