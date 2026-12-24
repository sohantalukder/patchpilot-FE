import { Code, ConnectError } from "@connectrpc/connect";

/** The API error codes the dashboards act on; everything else is "other". */
export type RpcCode =
  | "unauthenticated"
  | "permission_denied"
  | "not_found"
  | "invalid_argument"
  | "failed_precondition"
  | "already_exists"
  | "resource_exhausted"
  | "aborted"
  | "other";

const known: Partial<Record<Code, RpcCode>> = {
  [Code.Unauthenticated]: "unauthenticated",
  [Code.PermissionDenied]: "permission_denied",
  [Code.NotFound]: "not_found",
  [Code.InvalidArgument]: "invalid_argument",
  [Code.FailedPrecondition]: "failed_precondition",
  [Code.AlreadyExists]: "already_exists",
  [Code.ResourceExhausted]: "resource_exhausted",
  [Code.Aborted]: "aborted",
};

/**
 * The Connect code of an RPC failure. Screens choose their own copy from it and
 * never render the raw message, which can carry internal detail.
 */
export function rpcCode(error: unknown): RpcCode {
  return (error instanceof ConnectError && known[error.code]) || "other";
}

/** True only when the API says the caller has no valid session; outages and other failures are not sign-outs. */
export function isUnauthenticated(error: unknown): boolean {
  return rpcCode(error) === "unauthenticated";
}
