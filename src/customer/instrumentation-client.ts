import { lastRequestId } from "@patchpilot/api/transport";
import { installBrowserReporter } from "@patchpilot/ui/error-reporting/report";

// Window errors and unhandled rejections go to our own logs (ADR-0022).
installBrowserReporter("customer", "/api/v1/client-errors", lastRequestId);
