"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Mirrors the prototype's initReveals(): reveal-on-scroll via
 *  IntersectionObserver; under reduced motion everything is
 *  revealed immediately. Re-runs per route so .reveal elements on
 *  client-navigated pages (e.g. /specimen/[id]) get observed too. */
export function RevealInit() {
  const pathname = usePathname();

  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".reveal");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
