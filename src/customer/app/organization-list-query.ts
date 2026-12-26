import { api } from "./api";

/** Query key of the caller's organizations. */
export const organizationsKey = ["organizations"] as const;

/** Loads the organizations the caller belongs to. */
export async function listOrganizations() {
  // shortcut: first 200 only (the API max); page through if an org outgrows it.
  return (await api.organizations.listOrganizations({ pageSize: 200 })).organizations;
}
