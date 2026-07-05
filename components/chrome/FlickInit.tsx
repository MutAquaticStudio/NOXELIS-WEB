"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Mirrors the prototype's initFlick(): desynchronizes the flicker
 *  animation by assigning each .flick a random delay after mount.
 *  Runs post-mount only — never during render (hydration safety) —
 *  and re-runs per route to catch newly navigated-in elements. */
export function FlickInit() {
  const pathname = usePathname();

  useEffect(() => {
    document.querySelectorAll<HTMLElement>(".flick").forEach((el) => {
      if (el.style.animationDelay) return;
      el.style.animationDelay = (Math.random() * 9).toFixed(2) + "s";
    });
  }, [pathname]);

  return null;
}
