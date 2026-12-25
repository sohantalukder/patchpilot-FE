import { createNextConfig } from "@patchpilot/config/next";

export default createNextConfig({
  apiOriginVar: "CUSTOMER_API_ORIGIN",
  indexable: false,
  localOrigin: "http://127.0.0.1:3000",
  // Paddle's checkout frame (ADR-0019) offers wallet payments; nothing else may.
  paymentOrigins: ["https://buy.paddle.com", "https://sandbox-buy.paddle.com"],
});
