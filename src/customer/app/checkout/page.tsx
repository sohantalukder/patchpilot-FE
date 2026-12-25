import { Suspense } from "react";

import { PaddleCheckout } from "./paddle-checkout";

export default function CheckoutPage() {
  return (
    <Suspense>
      <PaddleCheckout />
    </Suspense>
  );
}
