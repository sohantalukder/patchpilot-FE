/**
 * Client-side copy of the API's display-name rule for organizations and API
 * tokens (trimmed, 1 to 100 characters, no control characters), for early
 * feedback only; the API decides.
 * Returns the problem to show, or undefined when the name is acceptable.
 */
export function nameError(value: string, thing: string): string | undefined {
  const name = value.trim();
  const length = [...name].length;
  if (length === 0) return `Enter a name for the ${thing}.`;
  if (length > 100) return `Use 100 characters or fewer (${length} now).`;
  if (/\p{Cc}/u.test(name)) return "Remove tabs, line breaks and other control characters.";
  return undefined;
}
