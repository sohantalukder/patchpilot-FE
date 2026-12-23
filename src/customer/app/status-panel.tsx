"use client";

import { ApiStatusPanel } from "@patchpilot/ui/api-status";

import { api } from "./api";

async function check() {
  return (await api.status.getStatus({})).ready;
}

/** Live readiness of the Customer API, fetched over Connect RPC through this app's /api proxy. */
export function StatusPanel() {
  return <ApiStatusPanel service="Customer API" check={check} />;
}
