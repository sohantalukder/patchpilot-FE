import { createNextConfig } from "@patchpilot/config/next";

export default createNextConfig({ apiOriginVar: "CUSTOMER_API_ORIGIN", indexable: false, localOrigin: "http://127.0.0.1:3000" });
