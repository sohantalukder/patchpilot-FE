/**
 * Where the customer console lives: NEXT_PUBLIC_CONSOLE_URL at build time, or the local console (port 3000) in
 * development, so Sign in and Sign up always work locally.
 */
export const consoleUrl =
  process.env.NEXT_PUBLIC_CONSOLE_URL?.replace(/\/+$/, "") || (process.env.NODE_ENV === "production" ? undefined : "http://127.0.0.1:3000");

function login(signup: boolean) {
  if (!consoleUrl) return "/docs/get-started#create-account";
  return `${consoleUrl}/api/v1/auth/login?returnTo=%2F${signup ? "&signup=true" : ""}`;
}

/** The console's sign-in link. Without a console (a production build with no NEXT_PUBLIC_CONSOLE_URL), the get started page. */
export const signInUrl = login(false);

/** The console's create-an-account link (the identity provider's sign-up form), with the same fallback. */
export const signUpUrl = login(true);
