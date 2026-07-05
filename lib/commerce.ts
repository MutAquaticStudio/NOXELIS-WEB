/* COMMERCE ADAPTER — the only backend touchpoint. The UI never
   calls a backend directly; it goes through this contract.
   provider 'mock' simulates a gateway. To go live:
   · Cloudflare : POST /api/orders (Workers + D1, PORT_PLAN Phase 5)
   · Shopify    : cartCreate via Storefront API → redirect to checkoutUrl
   · Medusa     : POST /store/carts → line-items → complete cart
   Keep the same signature; the UI never needs to change. */

import type { CartLine } from "./cart";

export type CheckoutResult = { ok: boolean; orderId: string };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const CommerceAdapter = {
  provider: "mock" as const,

  async checkout(
    lines: CartLine[],
    onStep: (step: string) => void = () => {}
  ): Promise<CheckoutResult> {
    const reduced =
      typeof matchMedia !== "undefined" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches;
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
  },
};
