import { rpcCode, type RpcCode } from "@patchpilot/api/errors";

const defaults: Partial<Record<RpcCode, string>> = {
  permission_denied: "You don't have permission to do that.",
  not_found: "That no longer exists. Refresh the page.",
};

/** Fixed copy for a failed action, by API error code. Never the raw message. */
export function actionErrorMessage(error: unknown, copy: Partial<Record<RpcCode, string>> = {}): string {
  const code = rpcCode(error);
  return copy[code] ?? defaults[code] ?? "Something went wrong. Try again.";
}
