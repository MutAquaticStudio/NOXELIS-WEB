"use client";

import { useEffect } from "react";

/** Mirrors the prototype's initFlick(): desynchronizes the flicker
 *  animation by assigning each .flick a random delay after mount.
 *  Runs post-mount only — never during render (hydration safety). */
export function FlickInit() {
  useEffect(() => {
    document.querySelectorAll<HTMLElement>(".flick").forEach((el) => {
      el.style.animationDelay = (Math.random() * 9).toFixed(2) + "s";
    });
  }, []);

  return null;
}
