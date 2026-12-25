"use client";

import { ApiStatusPanel } from "@patchpilot/ui/api-status";

import { api } from "./api";

async function check() {
  return (await api.status.getStatus({})).ready;
}

/** Live readiness of the Staff API, fetched over Connect RPC through this app's /api proxy. Compact in the header. */
export function StatusPanel({ compact = false }: { compact?: boolean }) {
  return <ApiStatusPanel service="Staff API" check={check} compact={compact} />;
}
