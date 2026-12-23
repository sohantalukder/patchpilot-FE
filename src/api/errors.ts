import { Code, ConnectError } from "@connectrpc/connect";

/** True only when the API says the caller has no valid session; outages and other failures are not sign-outs. */
export function isUnauthenticated(error: unknown): boolean {
  return error instanceof ConnectError && error.code === Code.Unauthenticated;
}

/** True when the API rejected an input value; the UI shows its own copy for the field, never the raw message. */
export function isInvalidArgument(error: unknown): boolean {
  return error instanceof ConnectError && error.code === Code.InvalidArgument;
}
