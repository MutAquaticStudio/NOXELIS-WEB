"use client";

import { useEffect, useState } from "react";
import { useCartUI } from "@/lib/cart";

export function Toast() {
  const toast = useCartUI((s) => s.toast);
  const [show, setShow] = useState(false);
  const [seen, setSeen] = useState(toast);

  /* show synchronously with the new toast (render-adjust pattern) */
  if (toast !== seen) {
    setSeen(toast);
    if (toast) setShow(true);
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setShow(false), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <div className={show ? "toast mono show" : "toast mono"} role="status">
      {toast?.msg}
    </div>
  );
}
