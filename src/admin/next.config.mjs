import { createNextConfig } from "@patchpilot/config/next";

export default createNextConfig({ apiOriginVar: "ADMIN_API_ORIGIN", indexable: false, localOrigin: "http://127.0.0.1:3001" });
