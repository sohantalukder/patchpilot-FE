// Type-level checks run by `npm run typecheck`; never imported at runtime.
import { createCustomerApiClient } from "./index";

export async function customerContractChecks() {
  const client = createCustomerApiClient("/api");
  const { data, error } = await client.GET("/readyz");
  const ready: "ready" | undefined = data?.status;
  const code: string | undefined = error?.code;

  // @ts-expect-error paths outside the contract do not compile
  await client.GET("/v1/not-in-contract");
  // @ts-expect-error methods outside the contract do not compile
  await client.POST("/healthz");

  return { ready, code };
}
