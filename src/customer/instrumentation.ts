import { reportServerError } from "@patchpilot/ui/error-reporting/report";

/** Next.js server render errors go to our own logs (ADR-0022). */
export async function onRequestError(error: unknown, request: { path: string }) {
  await reportServerError("customer", process.env.CUSTOMER_API_ORIGIN, error, request.path);
}
