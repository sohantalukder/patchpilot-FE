import { api } from "./api";

/** Query key of the caller's organizations. */
export const organizationsKey = ["organizations"] as const;

/** Loads the organizations the caller belongs to. */
export async function listOrganizations() {
  return (await api.organizations.listOrganizations({})).organizations;
}
