"use client";

import { useEffect, useRef } from "react";

/* Specimen stage with pointer tilt on the bottle (initTilt port).
   Disabled for touch pointers and under reduced motion. */
export function DossierStage({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const stage = ref.current;
    if (!stage) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (matchMedia("(pointer: coarse)").matches) return;
    const b = stage.querySelector<HTMLElement>(".bottle");
    if (!b) return;

    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      b.style.transform = `rotateY(${(x * 12).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg)`;
    };
    const onLeave = () => {
      b.style.transform = "";
    };
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);
    return () => {
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <figure className="dossier-stage" ref={ref}>
      {children}
    </figure>
  );
}
