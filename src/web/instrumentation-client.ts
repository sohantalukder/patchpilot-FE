import { installBrowserReporter } from "@patchpilot/ui/error-reporting/report";

// Window errors and unhandled rejections go to our own logs (ADR-0022).
installBrowserReporter("web", "/api/client-errors");
