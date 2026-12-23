/**
 * Early feedback for the invite address; the API decides (a single plain
 * address of at most 320 characters, compared lower-cased).
 * Returns the problem to show, or undefined when it looks like one address.
 */
export function inviteEmailError(value: string): string | undefined {
  const email = value.trim();
  if (!email) return "Enter the email address to invite.";
  if (email.length > 320 || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email)) {
    return "Enter one email address, like name@example.com.";
  }
  return undefined;
}
