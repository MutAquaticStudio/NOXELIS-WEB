"use client";

import { useEffect, useState } from "react";

const BASE_N = 40.7128;
const BASE_W = 74.006;

/** Live coordinate readout in the top-right annotation block.
 *  Mirrors initCoords(): jitters every 1800ms, still under
 *  reduced motion, paused while the tab is hidden. */
export function CoordTicker() {
  const [n, setN] = useState(BASE_N.toFixed(4));
  const [w, setW] = useState(BASE_W.toFixed(4));

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (document.hidden) return;
      setN((BASE_N + (Math.random() - 0.5) * 0.0009).toFixed(4));
      setW((BASE_W + (Math.random() - 0.5) * 0.0009).toFixed(4));
    }, 1800);
    return () => clearInterval(id);
  }, []);

  return (
    <>
      <span className="coord">{n}° N</span>
      <br />
      <span className="coord">{w}° W</span>
    </>
  );
}
