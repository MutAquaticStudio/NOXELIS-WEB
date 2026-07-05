"use client";

import { useEffect, useRef, useState } from "react";

const LINES = [
  "INITIALIZING OLFACTIVE MATRIX",
  "CALIBRATING SENSOR ARRAY",
  "SKIN INTERFACE — READY",
];

/** Boot / calibration overlay. Skippable by click; under
 *  prefers-reduced-motion it dismisses immediately (JS check —
 *  the CSS animation kill alone would leave the timed sequence
 *  visibly stuck, so the whole wait() chain must be skipped). */
export function BootSequence() {
  const [line, setLine] = useState(LINES[0]);
  const [barFull, setBarFull] = useState(false);
  const [done, setDone] = useState(false);
  const [removed, setRemoved] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      setDone(true);
      setTimeout(() => setRemoved(true), 800);
    };

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    const raf = requestAnimationFrame(() => setBarFull(true));
    LINES.forEach((l, i) => {
      timers.push(setTimeout(() => setLine(l), i * 440));
    });
    timers.push(setTimeout(finish, LINES.length * 440 + 260));

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    };
  }, []);

  if (removed) return null;

  return (
    <div
      id="boot"
      className={done ? "done" : undefined}
      role="status"
      aria-label="Loading"
      onClick={() => {
        if (!doneRef.current) {
          doneRef.current = true;
          setDone(true);
          setTimeout(() => setRemoved(true), 800);
        }
      }}
    >
      <div className="boot-inner">
        <div className="boot-title">
          NØXELIS <span>OS</span>
        </div>
        <div className="boot-line">{line}</div>
        <div className="boot-bar">
          <i style={{ width: barFull ? "100%" : 0 }}></i>
        </div>
        <div className="boot-meta mono">MOLECULE / INTENT / IMPACT</div>
      </div>
    </div>
  );
}
