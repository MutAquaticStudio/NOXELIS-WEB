"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/* Escape returns to the collection (prototype behavior), unless
   an overlay (mobile menu / future cart drawer) is open — those
   own the Escape key first. */
export function DossierEscape() {
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.body.classList.contains("menu-open")) return;
      if (document.body.classList.contains("cart-open")) return;
      router.push("/#collection");
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [router]);

  return null;
}
