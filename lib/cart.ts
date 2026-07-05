"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type CartLine = { id: string; qty: number };

type CartState = {
  lines: CartLine[];
  add: (id: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

/* Mirrors the prototype Store: qty capped at 9, qty < 1 removes
   the line. Persisted to sessionStorage per PORT_PLAN; hydration
   is deferred (skipHydration) and triggered from CartDrawer so the
   first client render matches the server-rendered empty state. */
export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (id, qty = 1) =>
        set((s) => {
          const line = s.lines.find((l) => l.id === id);
          return line
            ? {
                lines: s.lines.map((l) =>
                  l.id === id ? { ...l, qty: Math.min(9, l.qty + qty) } : l
                ),
              }
            : { lines: [...s.lines, { id, qty }] };
        }),
      setQty: (id, qty) =>
        set((s) => ({
          lines:
            qty < 1
              ? s.lines.filter((l) => l.id !== id)
              : s.lines.map((l) => (l.id === id ? { ...l, qty } : l)),
        })),
      remove: (id) => set((s) => ({ lines: s.lines.filter((l) => l.id !== id) })),
      clear: () => set({ lines: [] }),
    }),
    {
      name: "noxelis-cart",
      storage: createJSONStorage(() => sessionStorage),
      skipHydration: true,
    }
  )
);

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0);

/* D1 (and therefore product prices) is only reachable server-side —
   the browser gets prices from /api/products/summary instead (see
   CartDrawer), so the subtotal takes that price map as a parameter
   rather than looking products up itself. */
export const cartSubtotal = (lines: CartLine[], priceById: Record<string, number>) =>
  lines.reduce((n, l) => n + l.qty * (priceById[l.id] ?? 0), 0);

/* Drawer visibility + toast live outside the persisted slice. */
type CartUIState = {
  cartOpen: boolean;
  toast: { msg: string; key: number } | null;
  openCart: () => void;
  closeCart: () => void;
  showToast: (msg: string) => void;
};

export const useCartUI = create<CartUIState>((set) => ({
  cartOpen: false,
  toast: null,
  openCart: () => set({ cartOpen: true }),
  closeCart: () => set({ cartOpen: false }),
  showToast: (msg) => set({ toast: { msg, key: Date.now() } }),
}));
