"use client";

import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/products";

/* Port of the prototype's EvoTimeline class. Auto-plays every
   3600ms; pauses on hover, while scrolled out of view, and while
   the tab is hidden. Nodes are clickable. Under reduced motion it
   parks on the SKIN REACTION phase with no autoplay and no fades. */
export function ScentTimeline({ product }: { product: Product }) {
  const evolution = product.evolution;
  const n = evolution.length;

  const rootRef = useRef<HTMLDivElement>(null);
  const iRef = useRef(0);
  const reducedRef = useRef(false);
  const pauseRef = useRef({ hover: false, off: false });
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [i, setI] = useState(0);
  const [desc, setDesc] = useState(evolution[0].d);
  const [descVisible, setDescVisible] = useState(true);

  const go = (idx: number) => {
    iRef.current = idx;
    setI(idx);
    if (reducedRef.current) {
      setDesc(evolution[idx].d);
      return;
    }
    setDescVisible(false);
    if (fadeTimer.current) clearTimeout(fadeTimer.current);
    fadeTimer.current = setTimeout(() => {
      setDesc(evolution[idx].d);
      setDescVisible(true);
    }, 200);
  };

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    reducedRef.current = reduced;
    if (reduced) {
      // park on the mid phase, generalized for any evolution length
      queueMicrotask(() => go(Math.floor((n - 1) / 2)));
      return;
    }

    const timer = setInterval(() => {
      const p = pauseRef.current;
      if (!p.hover && !p.off && !document.hidden) go((iRef.current + 1) % n);
    }, 3600);

    const root = rootRef.current;
    const onEnter = () => (pauseRef.current.hover = true);
    const onLeave = () => (pauseRef.current.hover = false);
    root?.addEventListener("pointerenter", onEnter);
    root?.addEventListener("pointerleave", onLeave);

    let io: IntersectionObserver | undefined;
    if (root) {
      io = new IntersectionObserver(
        ([en]) => (pauseRef.current.off = !en.isIntersecting),
        { threshold: 0.15 }
      );
      io.observe(root);
    }

    return () => {
      clearInterval(timer);
      if (fadeTimer.current) clearTimeout(fadeTimer.current);
      root?.removeEventListener("pointerenter", onEnter);
      root?.removeEventListener("pointerleave", onLeave);
      io?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  const s = evolution[i];

  return (
    <div className="evo" ref={rootRef} aria-label="Skin evolution timeline">
      <div className="evo-track">
        <div className="evo-line"></div>
        <div className="evo-prog" style={{ width: `${(i / (n - 1)) * 100}%` }}></div>
        {evolution.map((st, idx) => (
          <button
            key={st.t}
            className={`evo-node${idx <= i ? " on" : ""}${idx === i ? " cur" : ""}`}
            style={{ left: `${((idx / (n - 1)) * 100).toFixed(2)}%` }}
            aria-label={`${st.phase} at ${st.t}`}
            onClick={() => go(idx)}
          >
            <span className="t">{st.t}</span>
            <i></i>
            <span className="ph">{st.phase}</span>
          </button>
        ))}
      </div>
      <div className="evo-read">
        <div>
          <div className="evo-phase mono">
            {s.t} — {s.phase}
          </div>
          <p className="evo-desc" style={{ opacity: descVisible ? 1 : 0 }}>
            {desc}
          </p>
        </div>
        <div className="evo-bars">
          {(["TOP", "HEART", "BASE"] as const).map((label, bi) => (
            <div className="evo-bar" key={label}>
              <div className="evo-bar-track">
                <i style={{ height: `${s.mix[bi] * 100}%` }}></i>
              </div>
              <span className="mono">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
