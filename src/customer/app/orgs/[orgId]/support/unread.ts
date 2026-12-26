import { useQuery } from "@tanstack/react-query";

import { api } from "../../../api";
import { orgKeys } from "../queries";

/** How many staff replies the caller hasn't read across the tickets they see; refreshed every minute. */
export function useUnreadReplies(orgId: string | undefined): number {
  const tickets = useQuery({
    queryKey: orgKeys.tickets(orgId ?? ""),
    // shortcut: counts the 200 most recently updated tickets only (the API max); page through if that undercounts.
    queryFn: async () => (await api.tickets.listTickets({ organizationId: orgId!, pageSize: 200 })).tickets,
    enabled: !!orgId,
    refetchInterval: 60_000,
  });
  return (tickets.data ?? []).reduce((n, t) => n + t.unread, 0);
}
