/** Contact request states and topics in words for staff (ADR-0033). */
export const contactStateLabel: Record<string, string> = {
  open: "New",
  answered: "Answered",
  closed: "Closed",
};

export const contactTopicLabel: Record<string, string> = {
  sales: "Sales",
  support: "Support",
  security: "Security",
  other: "Other",
};

export const contactStateFilters = [
  { value: "all", label: "Every state" },
  ...Object.entries(contactStateLabel).map(([value, label]) => ({ value, label })),
];

export function contactStateVariant(state: string): "warning" | "success" | "secondary" {
  if (state === "open") return "warning";
  if (state === "answered") return "success";
  return "secondary";
}

export const contactRequestsKey = (state: string) => ["contact-requests", state] as const;
export const contactRequestKey = (id: string) => ["contact-request", id] as const;
