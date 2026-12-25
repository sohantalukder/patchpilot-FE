import { apiMessage, rpcCode, type RpcCode } from "@patchpilot/api/errors";

const defaults: Partial<Record<RpcCode, string>> = {
  permission_denied: "You don't have permission to do that.",
  not_found: "That no longer exists. Refresh the page.",
};

/**
 * What to tell someone whose action failed: the API's own explanation when it gave one (its problem detail is
 * written to be shown), else this screen's copy for the error code, else a generic line. Never raw transport text.
 */
export function actionErrorMessage(error: unknown, copy: Partial<Record<RpcCode, string>> = {}): string {
  const code = rpcCode(error);
  return apiMessage(error) ?? copy[code] ?? defaults[code] ?? copy.other ?? "Something went wrong. Try again.";
}
