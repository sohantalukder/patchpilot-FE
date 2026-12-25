/** Ticket statuses in words for staff (ADR-0023). */
export const ticketStatusLabel: Record<string, string> = {
  open: "Open",
  waiting_on_support: "Waiting on us",
  waiting_on_customer: "Waiting on customer",
  resolved: "Resolved",
};

export const statusFilters = [
  { value: "all", label: "Every status" },
  ...Object.entries(ticketStatusLabel).map(([value, label]) => ({ value, label })),
];

export const assigneeFilters = [
  { value: "all", label: "Everyone" },
  { value: "me", label: "Assigned to me" },
  { value: "unassigned", label: "Unassigned" },
];

export function ticketStatusVariant(status: string): "warning" | "success" | "secondary" {
  if (status === "waiting_on_support" || status === "open") return "warning";
  if (status === "resolved") return "success";
  return "secondary";
}

export const ticketsKey = (status: string, assignee: string) => ["tickets", status, assignee] as const;
export const ticketKey = (id: string) => ["ticket", id] as const;
