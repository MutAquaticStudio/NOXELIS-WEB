"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart, useCartUI, cartSubtotal } from "@/lib/cart";
import { byId, money } from "@/lib/products";
import { CommerceAdapter } from "@/lib/commerce";
import { BottleArt } from "@/components/catalog/BottleArt";
import { CornerBrackets } from "@/components/hero/CornerBrackets";

type Checkout =
  | { phase: "idle" }
  | { phase: "running"; log: string[] }
  | { phase: "done"; orderId: string };

export function CartDrawer() {
  const router = useRouter();
  const lines = useCart((s) => s.lines);
  const setQty = useCart((s) => s.setQty);
  const add = useCart((s) => s.add);
  const remove = useCart((s) => s.remove);
  const clear = useCart((s) => s.clear);
  const cartOpen = useCartUI((s) => s.cartOpen);
  const closeCart = useCartUI((s) => s.closeCart);
  const [checkout, setCheckout] = useState<Checkout>({ phase: "idle" });
  const closeRef = useRef<HTMLButtonElement>(null);

  /* rehydrate the sessionStorage cart after mount (skipHydration) */
  useEffect(() => {
    useCart.persist.rehydrate();
  }, []);

  useEffect(() => {
    document.body.classList.toggle("cart-open", cartOpen);
    if (cartOpen) closeRef.current?.focus();
    return () => document.body.classList.remove("cart-open");
  }, [cartOpen]);

  /* cart owns Escape first (prototype priority: cart → menu → dossier) */
  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        closeCart();
      }
    };
    addEventListener("keydown", onKey, { capture: true });
    return () => removeEventListener("keydown", onKey, { capture: true });
  }, [cartOpen, closeCart]);

  /* mirror the prototype's renderCart(): any cart mutation while a
     finished order is showing resets the foot (render-adjust) */
  const [seenLines, setSeenLines] = useState(lines);
  if (lines !== seenLines) {
    setSeenLines(lines);
    if (checkout.phase === "done" && lines.length > 0) setCheckout({ phase: "idle" });
  }

  const runCheckout = async () => {
    setCheckout({ phase: "running", log: [] });
    const res = await CommerceAdapter.checkout(lines, (step) => {
      setCheckout((c) =>
        c.phase === "running" ? { ...c, log: [...c.log, `${step} ▸ OK`] } : c
      );
    });
    setCheckout({ phase: "done", orderId: res.orderId });
  };

  const joined = lines
    .map((l) => ({ ...l, p: byId(l.id) }))
    .filter((l): l is typeof l & { p: NonNullable<ReturnType<typeof byId>> } => !!l.p);

  return (
    <>
      <div className="scrim" aria-hidden="true" onClick={closeCart}></div>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Cart">
        <div className="drawer-head">
          <h3>
            CART <span>{"// MANIFEST"}</span>
          </h3>
          <button className="drawer-close" ref={closeRef} aria-label="Close cart" onClick={closeCart}>
            ×
          </button>
        </div>
        <div className="drawer-body">
          {joined.length === 0 ? (
            <div className="cart-empty">
              <p>
                MANIFEST EMPTY
                <br />
                NO SPECIMENS LOGGED
              </p>
              <br />
              <button
                className="btn"
                onClick={() => {
                  closeCart();
                  router.push("/#collection");
                }}
              >
                <CornerBrackets />
                EXPLORE COLLECTION
              </button>
            </div>
          ) : (
            joined.map(({ p, qty }) => (
              <div className="cart-row" key={p.id}>
                <div className="cart-thumb">
                  <BottleArt product={p} w={30} ctx="cart" />
                </div>
                <div className="cart-info">
                  <div className="code mono">{p.code}</div>
                  <div className="name">{p.name}</div>
                  <div className="sub mono">
                    {p.concentration} · {p.volume}
                  </div>
                </div>
                <div className="cart-ctrl">
                  <div className="qty mono">
                    <button aria-label="Decrease quantity" onClick={() => setQty(p.id, qty - 1)}>
                      −
                    </button>
                    <span>{qty}</span>
                    <button aria-label="Increase quantity" onClick={() => add(p.id)}>
                      +
                    </button>
                  </div>
                  <div className="price">{money(p.price * qty)}</div>
                  <button className="rm mono" onClick={() => remove(p.id)}>
                    REMOVE ×
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="drawer-foot">
          {joined.length > 0 && checkout.phase !== "done" && (
            <>
              <div className="sub-row mono">
                <span>SUBTOTAL</span>
                <b>
                  {money(cartSubtotal(lines))}{" "}
                  <span style={{ fontSize: 9, color: "var(--dim)" }}>USD</span>
                </b>
              </div>
              <div className="ship-note mono">SHIPPING &amp; DUTIES CALCULATED AT TRANSMISSION</div>
              <button
                className="btn solid checkout-btn"
                onClick={runCheckout}
                disabled={checkout.phase === "running"}
                style={checkout.phase === "running" ? { opacity: 0.35 } : undefined}
              >
                <CornerBrackets />
                SECURE CHECKOUT
              </button>
              <div className="gateway-note mono">
                TLS 1.3 {"//"} GATEWAY: MOCK — ADAPTER READY FOR SHOPIFY / MEDUSA
              </div>
              {checkout.phase === "running" && (
                <div className="checkout-log">
                  {checkout.log.map((l) => (
                    <div key={l}>{l}</div>
                  ))}
                </div>
              )}
            </>
          )}
          {checkout.phase === "done" && (
            <div className="checkout-done">
              <h4>ORDER {checkout.orderId} — LOGGED · SIMULATION</h4>
              <p>
                This storefront runs a mock gateway. Wire{" "}
                <span className="mono">CommerceAdapter.checkout()</span> to the Shopify
                Storefront API or Medusa to process live orders — cart lines and totals are
                already structured for it.
              </p>
              <button
                className="btn solid checkout-btn"
                onClick={() => {
                  clear();
                  closeCart();
                  setCheckout({ phase: "idle" });
                }}
              >
                <CornerBrackets />
                RETURN TO SYSTEM
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
