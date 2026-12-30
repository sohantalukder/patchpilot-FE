import { api } from "./api";

/** Query key of the caller's organizations. */
export const organizationsKey = ["organizations"] as const;

/** Loads the organizations the caller can open: those waiting to be deleted are left out (the full lists show them to owners). */
export async function listOrganizations() {
  // shortcut: first 200 only (the API max); page through if an org outgrows it.
  return (await api.organizations.listOrganizations({ pageSize: 200 })).organizations.filter((o) => !o.deleteTime);
}
