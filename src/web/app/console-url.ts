/**
 * Where the customer console lives for this deployment. The product is not public yet, so the site shows
 * no sign-in links unless this is set at build time.
 */
export const consoleUrl = process.env.NEXT_PUBLIC_CONSOLE_URL;
