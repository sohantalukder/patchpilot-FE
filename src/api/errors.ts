import { Code, ConnectError } from "@connectrpc/connect";
import { ProblemSchema, type Problem } from "@sohantalukder/patchpilot-rpc/common/v1/meta";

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
  | "unavailable"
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
  [Code.Unavailable]: "unavailable",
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

/**
 * The RFC 9457 problem the API attached to a failure (ADR-0018): status, code, a safe detail and the request ID to
 * quote to support. Undefined for failures that never reached the API.
 */
export function problemOf(error: unknown): Problem | undefined {
  return error instanceof ConnectError ? error.findDetails(ProblemSchema)[0] : undefined;
}

// The API's domain errors read "<kind>: <sentence>"; the kind duplicates the code.
const kindPrefix = /^(not found|invalid argument|quota exceeded|conflict|already exists|your role does not allow this|paid plans are not available yet): /i;

/**
 * The API's own explanation of a refused action, from the problem's detail (ADR-0018), for codes whose text the
 * API writes for people. Undefined for sign-outs, internal errors and failures that never reached the API.
 */
export function apiMessage(error: unknown): string | undefined {
  const code = rpcCode(error);
  if (code === "other" || code === "unauthenticated") return undefined;
  const detail = problemOf(error)?.detail?.trim();
  if (!detail || detail === "internal error") return undefined;
  const text = detail.replace(kindPrefix, "");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
