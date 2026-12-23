/** Staff sign-in through the API's OIDC flow; reauth forces a fresh login for step-up (role changes). */
export function staffSignInHref(returnTo: string, reauth = false) {
  const params = new URLSearchParams({ returnTo });
  if (reauth) params.set("reauth", "true");
  return `/api/v1/auth/login?${params}`;
}
