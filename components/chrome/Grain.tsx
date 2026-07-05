"use client";

import { useEffect } from "react";

/** Mirrors the prototype's initGrain(): paints canvas noise into
 *  the .fx-grain layer after mount (data URL, random per load). */
export function Grain() {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".fx-grain");
    if (!el) return;
    const c = document.createElement("canvas");
    c.width = c.height = 140;
    const x = c.getContext("2d");
    if (!x) return;
    const d = x.createImageData(140, 140);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 16;
    }
    x.putImageData(d, 0, 0);
    el.style.backgroundImage = `url(${c.toDataURL()})`;
  }, []);

  return null;
}
