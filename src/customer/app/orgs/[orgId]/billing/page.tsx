import { redirect } from "next/navigation";

import { routes } from "../../../routes";

/** Billing moved under Settings; old links and bookmarks land there. */
export default async function Page({ params }: { params: Promise<{ orgId: string }> }) {
  redirect(routes.billing((await params).orgId));
}
