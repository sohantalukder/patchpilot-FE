/** What the dashboard shows about its API. */
export type ApiStatusState = "checking" | "ready" | "not_ready" | "unreachable";

/** Maps a status query to a display state. `data` is the API's `ready` flag. */
export function toApiStatusState(query: { isPending: boolean; isError: boolean; data: boolean | undefined }): ApiStatusState {
  if (query.isPending) return "checking";
  if (query.isError) return "unreachable";
  return query.data ? "ready" : "not_ready";
}
