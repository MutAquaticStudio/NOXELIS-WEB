"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart, useCartUI, cartSubtotal } from "@/lib/cart";
import { money, type CartProduct } from "@/lib/products";
import { CommerceAdapter, type CheckoutDetails } from "@/lib/commerce";
import {
  PAYMENT_OPTIONS,
  BANK_TRANSFER_DETAILS,
  COD_NOTE,
  type PaymentMethod,
} from "@/lib/payment";
import { BottleArt } from "@/components/catalog/BottleArt";
import { CornerBrackets } from "@/components/hero/CornerBrackets";

type Checkout =
  | { phase: "idle" }
  | { phase: "form"; error?: string }
  | { phase: "running"; log: string[] }
  | { phase: "done"; orderId: string; paymentMethod: PaymentMethod; isGift: boolean };

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  address: "",
  note: "",
  giftRecipientEmail: "",
  giftMessage: "",
};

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
  const [form, setForm] = useState(EMPTY_FORM);
  const [payment, setPayment] = useState<PaymentMethod>("BANK_TRANSFER");
  const [isGift, setIsGift] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [products, setProducts] = useState<Record<string, CartProduct>>({});

  /* rehydrate the sessionStorage cart after mount (skipHydration) */
  useEffect(() => {
    useCart.persist.rehydrate();
  }, []);

  /* D1 is server-only — fetch the client-safe price/display summary
     once on mount rather than importing product data directly. */
  useEffect(() => {
    fetch("/api/products/summary")
      .then((r) => r.json() as Promise<CartProduct[]>)
      .then((list) => {
        setProducts(Object.fromEntries(list.map((p) => [p.id, p])));
      })
      .catch(() => {});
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

  /* any cart mutation while a finished order is showing resets the foot */
  const [seenLines, setSeenLines] = useState(lines);
  if (lines !== seenLines) {
    setSeenLines(lines);
    if (checkout.phase === "done" && lines.length > 0) setCheckout({ phase: "idle" });
  }

  const runCheckout = async () => {
    const details: CheckoutDetails = {
      customer: {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        address: form.address.trim(),
        note: form.note.trim() || undefined,
      },
      paymentMethod: payment,
    };
    if (details.customer.name.length < 2) {
      setCheckout({ phase: "form", error: "NAME REQUIRED" });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.customer.email)) {
      setCheckout({ phase: "form", error: "VALID EMAIL REQUIRED" });
      return;
    }
    if (details.customer.address.length < 8) {
      setCheckout({ phase: "form", error: "SHIPPING ADDRESS REQUIRED" });
      return;
    }
    if (isGift) {
      const recipientEmail = form.giftRecipientEmail.trim();
      const message = form.giftMessage.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
        setCheckout({ phase: "form", error: "VALID RECIPIENT EMAIL REQUIRED" });
        return;
      }
      if (!message) {
        setCheckout({ phase: "form", error: "WRITE A MESSAGE FOR THE RECIPIENT" });
        return;
      }
      details.gift = { recipientEmail, message };
    }
    setCheckout({ phase: "running", log: [] });
    const res = await CommerceAdapter.checkout(
      lines,
      (step) => {
        setCheckout((c) =>
          c.phase === "running" ? { ...c, log: [...c.log, `${step} ▸ OK`] } : c
        );
      },
      details
    );
    if (!res.ok) {
      setCheckout({ phase: "form", error: res.error ?? "TRANSMISSION FAILED" });
      return;
    }
    setCheckout({ phase: "done", orderId: res.orderId, paymentMethod: payment, isGift });
  };

  const joined = lines
    .map((l) => ({ ...l, p: products[l.id] }))
    .filter((l): l is typeof l & { p: CartProduct } => !!l.p);

  const field = (key: keyof typeof EMPTY_FORM) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value })),
  });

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
          {joined.length === 0 && checkout.phase !== "done" ? (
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
                  router.push("/collection");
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
          {joined.length > 0 && (checkout.phase === "idle" || checkout.phase === "form" || checkout.phase === "running") && (
            <div className="sub-row mono">
              <span>SUBTOTAL</span>
              <b>
                {money(
                  cartSubtotal(
                    lines,
                    Object.fromEntries(Object.values(products).map((p) => [p.id, p.price]))
                  )
                )}{" "}
                <span style={{ fontSize: 9, color: "var(--dim)" }}>USD</span>
              </b>
            </div>
          )}

          {joined.length > 0 && checkout.phase === "idle" && (
            <>
              <div className="ship-note mono">SHIPPING &amp; DUTIES CALCULATED AT TRANSMISSION</div>
              <button className="btn solid checkout-btn" onClick={() => setCheckout({ phase: "form" })}>
                <CornerBrackets />
                SECURE CHECKOUT
              </button>
              <div className="gateway-note mono">
                TLS 1.3 {"//"} GATEWAY: {CommerceAdapter.provider.toUpperCase()} — WORKERS + D1
              </div>
            </>
          )}

          {joined.length > 0 && checkout.phase === "form" && (
            <form
              className="checkout-form"
              onSubmit={(e) => {
                e.preventDefault();
                runCheckout();
              }}
            >
              <label>
                NAME
                <input required minLength={2} autoComplete="name" {...field("name")} />
              </label>
              <label>
                EMAIL
                <input required type="email" autoComplete="email" {...field("email")} />
              </label>
              <label>
                PHONE (OPTIONAL)
                <input autoComplete="tel" {...field("phone")} />
              </label>
              <label>
                SHIPPING ADDRESS
                <textarea required minLength={8} rows={2} autoComplete="street-address" {...field("address")} />
              </label>
              <label>
                NOTE (OPTIONAL)
                <input {...field("note")} />
              </label>
              <label className="admin-checkbox" style={{ marginTop: 4 }}>
                <input type="checkbox" checked={isGift} onChange={(e) => setIsGift(e.target.checked)} />
                THIS IS A TRANSMISSION (GIFT) — SEAL A MESSAGE FOR THE RECIPIENT
              </label>
              {isGift && (
                <>
                  <label>
                    RECIPIENT EMAIL — THEY&apos;RE NOTIFIED, NOT YOU
                    <input type="email" required {...field("giftRecipientEmail")} />
                  </label>
                  <label>
                    MESSAGE — SEALED UNTIL THEY OPEN IT, NEVER PRINTED ON THE PACKAGE
                    <textarea required rows={3} {...field("giftMessage")} />
                  </label>
                </>
              )}
              <div className="pay-opts" role="radiogroup" aria-label="Payment method">
                {PAYMENT_OPTIONS.map((opt) =>
                  opt.enabled ? (
                    <button
                      type="button"
                      key={opt.id}
                      className={payment === opt.id ? "pay-opt on" : "pay-opt"}
                      role="radio"
                      aria-checked={payment === opt.id}
                      onClick={() => setPayment(opt.id as PaymentMethod)}
                    >
                      {opt.label}
                    </button>
                  ) : (
                    <span key={opt.id} className="pay-opt soon" aria-disabled="true">
                      {opt.label}
                    </span>
                  )
                )}
              </div>
              {checkout.error && <div className="pay-note" role="alert">⚠ {checkout.error}</div>}
              <button className="btn solid checkout-btn" type="submit">
                <CornerBrackets />
                TRANSMIT ORDER
              </button>
            </form>
          )}

          {checkout.phase === "running" && (
            <div className="checkout-log">
              {checkout.log.map((l) => (
                <div key={l}>{l}</div>
              ))}
            </div>
          )}

          {checkout.phase === "done" && (
            <div className="checkout-done">
              <h4>ORDER {checkout.orderId} — LOGGED{CommerceAdapter.provider === "mock" ? " · SIMULATION" : ""}</h4>
              {checkout.paymentMethod === "BANK_TRANSFER" ? (
                <div className="pay-details">
                  BANK TRANSFER — SETTLE WITHIN 48H
                  <br />
                  BANK: {BANK_TRANSFER_DETAILS.bank}
                  <br />
                  ACCOUNT: {BANK_TRANSFER_DETAILS.account}
                  <br />
                  HOLDER: {BANK_TRANSFER_DETAILS.holder}
                  <br />
                  MEMO: {BANK_TRANSFER_DETAILS.memo(checkout.orderId)}
                </div>
              ) : (
                <div className="pay-details">{COD_NOTE}</div>
              )}
              <p>
                A confirmation will follow by email. Keep the order code — it is
                the tracking key for your transmission.
              </p>
              {checkout.isGift && (
                <div className="pay-note">
                  TRANSMISSION SEALED — the recipient has been notified separately. Your message was not
                  printed anywhere in this confirmation.
                </div>
              )}
              <button
                className="btn solid checkout-btn"
                onClick={() => {
                  clear();
                  closeCart();
                  setCheckout({ phase: "idle" });
                  setForm(EMPTY_FORM);
                  setIsGift(false);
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
