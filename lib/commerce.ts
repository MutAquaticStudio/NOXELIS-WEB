/* COMMERCE ADAPTER — the only backend touchpoint. The UI never
   calls a backend directly; it goes through this contract.
   Providers:
   · mock       : simulated gateway (prototype behavior), default.
   · cloudflare : POST /api/orders on the Workers + D1 API
                  (workers/orders-api). Selected via
                  NEXT_PUBLIC_COMMERCE_PROVIDER=cloudflare.
   Shopify/Medusa remain drop-in options behind this signature.
   The prototype signature checkout(lines, onStep) is extended with
   a third argument carrying customer + payment method — required
   for real orders, ignored by the mock. */

import type { CartLine } from "./cart";
import type { PaymentMethod } from "./payment";

export type CheckoutDetails = {
  customer: {
    name: string;
    email: string;
    phone?: string;
    address: string;
    note?: string;
  };
  paymentMethod: PaymentMethod;
  /* TRANSMISSION GIFT — sealed for the recipient, not the buyer.
     Ignored by the mock provider. */
  gift?: {
    recipientEmail: string;
    message: string;
  };
};

export type CheckoutResult = {
  ok: boolean;
  orderId: string;
  subtotal?: number;
  error?: string;
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const reducedMotion = () =>
  typeof matchMedia !== "undefined" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

const PROVIDER =
  process.env.NEXT_PUBLIC_COMMERCE_PROVIDER === "cloudflare" ? "cloudflare" : "mock";

const API_URL = process.env.NEXT_PUBLIC_COMMERCE_API ?? "http://localhost:8787";

async function mockCheckout(
  lines: CartLine[],
  onStep: (step: string) => void
): Promise<CheckoutResult> {
  const reduced = reducedMotion();
  const steps = [
    "VALIDATING MANIFEST",
    "ENCRYPTING TRANSMISSION",
    "PAYMENT GATEWAY — MOCK MODE",
  ];
  for (const s of steps) {
    await wait(reduced ? 60 : 460);
    onStep(s);
  }
  await wait(reduced ? 60 : 420);
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  return { ok: true, orderId: `NX-${stamp}-${Math.floor(Math.random() * 900) + 100}` };
}

async function cloudflareCheckout(
  lines: CartLine[],
  onStep: (step: string) => void,
  details: CheckoutDetails
): Promise<CheckoutResult> {
  const reduced = reducedMotion();
  await wait(reduced ? 60 : 380);
  onStep("VALIDATING MANIFEST");
  await wait(reduced ? 60 : 380);
  onStep("TRANSMITTING TO LAB");
  try {
    const res = await fetch(`${API_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lines,
        customer: details.customer,
        paymentMethod: details.paymentMethod,
        gift: details.gift,
      }),
    });
    const data = (await res.json()) as { ok: boolean; orderId?: string; subtotal?: number; error?: string };
    if (!res.ok || !data.ok || !data.orderId) {
      return { ok: false, orderId: "", error: data.error ?? `HTTP ${res.status}` };
    }
    onStep("ORDER LOGGED — D1");
    return { ok: true, orderId: data.orderId, subtotal: data.subtotal };
  } catch {
    return { ok: false, orderId: "", error: "TRANSMISSION FAILED — CHECK CONNECTION" };
  }
}

export const CommerceAdapter = {
  provider: PROVIDER,

  async checkout(
    lines: CartLine[],
    onStep: (step: string) => void = () => {},
    details?: CheckoutDetails
  ): Promise<CheckoutResult> {
    if (PROVIDER === "cloudflare") {
      if (!details) return { ok: false, orderId: "", error: "MISSING ORDER DETAILS" };
      return cloudflareCheckout(lines, onStep, details);
    }
    return mockCheckout(lines, onStep);
  },
};
