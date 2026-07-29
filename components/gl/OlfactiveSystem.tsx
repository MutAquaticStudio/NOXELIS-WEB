"use client";

/* The living instrument — port of the prototype's
   OlfactiveSystemBackground(). Atmosphere only: content never
   renders in WebGL. Constants mirror the prototype 1:1.
   Perf rules: device-aware DPR and particle tiers, a single static
   frame under prefers-reduced-motion (frameloop="demand"), and no
   continuous frame loop while the tab is hidden. */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import Galaxy from "./Galaxy";

type Fade = { mat: THREE.Material & { opacity: number }; base: number; amp: number; sp: number; ph: number };
type Spin = { obj: THREE.Object3D; sp: number };
type VisualQuality = "high" | "balanced" | "low";

type VisualEnvironment = {
  isMobile: boolean;
  reduced: boolean;
  visible: boolean;
  dpr: number;
  quality: VisualQuality;
};

type Instrument = {
  orbit: THREE.Group;
  gauge: THREE.Group;
  fades: Fade[];
  spins: Spin[];
  dotTex: THREE.CanvasTexture;
};

const GALAXY_FOCAL = [0.58, 0.46] as const;
const GALAXY_ROTATION = [0.98, 0.1] as const;
const GALAXY_PROFILES = {
  high: {
    density: 0.9,
    glowIntensity: 0.24,
    starSpeed: 0.3,
    speed: 0.55,
    twinkleIntensity: 0.2,
    rotationSpeed: 0.018,
  },
  balanced: {
    density: 0.72,
    glowIntensity: 0.18,
    starSpeed: 0.22,
    speed: 0.38,
    twinkleIntensity: 0.12,
    rotationSpeed: 0.012,
  },
  low: {
    density: 0.5,
    glowIntensity: 0.12,
    starSpeed: 0,
    speed: 0,
    twinkleIntensity: 0,
    rotationSpeed: 0,
  },
} satisfies Record<
  VisualQuality,
  {
    density: number;
    glowIntensity: number;
    starSpeed: number;
    speed: number;
    twinkleIntensity: number;
    rotationSpeed: number;
  }
>;

const circleGeo = (r: number, n = 128) =>
  new THREE.BufferGeometry().setFromPoints(
    new THREE.EllipseCurve(0, 0, r, r, 0, Math.PI * 2, false, 0).getPoints(n)
  );

const lineMat = (op: number) =>
  new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: op });

/* soft round sprite for dotted arcs */
function makeDotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 15);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.5, "rgba(255,255,255,.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

/* Imperative scene construction, called from an effect — random
   placement and three.js mutation are side effects by nature. */
function buildInstrument(): Instrument {
  const fades: Fade[] = [];
  const spins: Spin[] = [];
  const dotTex = makeDotTexture();

  /* — left orbital cluster: dotted arcs + one dashed ring — */
  const orbit = new THREE.Group();
  (
    [
      [26, 120, 0.5, 0.06],
      [36, 150, 0.34, -0.04],
      [47, 72, 0.26, 0.025],
    ] as const
  ).forEach(([r, n, op, sp]) => {
    const m = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.7,
      map: dotTex,
      transparent: true,
      opacity: op,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const ring = new THREE.Points(circleGeo(r, n), m);
    spins.push({ obj: ring, sp });
    fades.push({ mat: m, base: op, amp: op * 0.45, sp: 0.3 + Math.random() * 0.4, ph: Math.random() * 6 });
    orbit.add(ring);
  });
  const dashed = new THREE.LineLoop(
    circleGeo(41, 180),
    new THREE.LineDashedMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.3,
      dashSize: 2.4,
      gapSize: 3.6,
    })
  );
  dashed.computeLineDistances();
  spins.push({ obj: dashed, sp: -0.02 });
  orbit.add(dashed);
  orbit.rotation.x = 0.35;
  orbit.rotation.y = 0.22;

  /* — right radial gauge (bleeds off-screen, like the brand frame) — */
  const gauge = new THREE.Group();
  gauge.add(new THREE.LineLoop(circleGeo(30, 160), lineMat(0.5)));
  gauge.add(new THREE.LineLoop(circleGeo(21.5, 140), lineMat(0.28)));

  const tickPos: number[] = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const major = i % 8 === 0;
    const r1 = major ? 25.6 : 27.8;
    const r2 = 29.6;
    tickPos.push(Math.cos(a) * r1, Math.sin(a) * r1, 0, Math.cos(a) * r2, Math.sin(a) * r2, 0);
  }
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(tickPos), 3));
  const ticks = new THREE.LineSegments(tGeo, lineMat(0.55));
  spins.push({ obj: ticks, sp: 0.03 });
  gauge.add(ticks);

  [
    [34.4, 1.03, 1.37, 0.2],
    [38.4, 1.5, 1.78, 0.15],
    [41.2, 0.67, 0.9, 0.12],
  ].forEach(([radius, from, to, opacity]) => {
    const mat = lineMat(opacity);
    fades.push({ mat, base: opacity, amp: opacity * 0.55, sp: 0.2, ph: from * 2 });
    gauge.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(
          new THREE.EllipseCurve(0, 0, radius, radius, from, to, false, 0).getPoints(20)
        ),
        mat
      )
    );
  });

  const needle = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-40, -40, 0),
      new THREE.Vector3(40, 40, 0),
    ]),
    lineMat(0.5)
  );
  spins.push({ obj: needle, sp: -0.012 });
  gauge.add(needle);

  const n2 = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-9, 17, 0),
    ]),
    lineMat(0.4)
  );
  spins.push({ obj: n2, sp: 0.05 });
  gauge.add(n2);

  const arcMat = lineMat(0.3);
  fades.push({ mat: arcMat, base: 0.28, amp: 0.28, sp: 0.5, ph: 0 });
  gauge.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(
        new THREE.EllipseCurve(0, 0, 33.4, 33.4, -0.4, 0.7, false, 0).getPoints(40)
      ),
      arcMat
    )
  );

  gauge.add(new THREE.LineLoop(circleGeo(1.6, 24), lineMat(0.8)));

  return { orbit, gauge, fades, spins, dotTex };
}

function disposeInstrument(built: Instrument) {
  [built.orbit, built.gauge].forEach((root) =>
    root.traverse((o) => {
      const obj = o as THREE.Mesh;
      obj.geometry?.dispose();
      const m = obj.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
      else m?.dispose();
    })
  );
  built.dotTex.dispose();
}

function InstrumentLayer({
  isMobile,
  parallax,
}: {
  isMobile: boolean;
  parallax: boolean;
}) {
  const { scene, invalidate } = useThree();
  const built = useRef<Instrument | null>(null);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const time = useRef(0);

  useEffect(() => {
    const inst = buildInstrument();
    scene.add(inst.orbit, inst.gauge);
    built.current = inst;
    invalidate(); // ensure the one static frame under frameloop="demand"
    return () => {
      scene.remove(inst.orbit, inst.gauge);
      disposeInstrument(inst);
      built.current = null;
    };
  }, [scene, invalidate]);

  /* mouse parallax — lerped, disabled on touch / reduced motion */
  useEffect(() => {
    if (!parallax) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.tx = e.clientX / innerWidth - 0.5;
      pointer.current.ty = e.clientY / innerHeight - 0.5;
    };
    addEventListener("pointermove", onMove, { passive: true });
    return () => removeEventListener("pointermove", onMove);
  }, [parallax]);

  useFrame((state, delta) => {
    const inst = built.current;
    if (!inst) return;
    const { camera, viewport } = state;
    const dt = Math.min(delta, 0.05);
    time.current += dt;
    const t = time.current;

    inst.spins.forEach((s) => (s.obj.rotation.z += s.sp * dt));
    inst.fades.forEach((f) => (f.mat.opacity = Math.max(0, f.base + f.amp * Math.sin(t * f.sp + f.ph))));

    /* layout — compose against the actual viewport (world units at z=0) */
    const wh = viewport.height;
    const ww = viewport.width;
    inst.gauge.scale.setScalar((isMobile ? wh * 0.62 : wh * 0.92) / 60);
    inst.gauge.position.set(ww * 0.52, isMobile ? -wh * 0.3 : -wh * 0.04, 0);
    inst.orbit.scale.setScalar((isMobile ? wh * 0.5 : wh * 0.62) / 47);
    inst.orbit.position.set(-ww * 0.52, -wh * 0.16, -8);

    const M = pointer.current;
    M.x += (M.tx - M.x) * 0.04;
    M.y += (M.ty - M.y) * 0.04;
    camera.position.x = M.x * 5;
    camera.position.y = -M.y * 3.2;
    camera.lookAt(0, 0, 0);
  });

  return null;
}

function readVisualEnvironment(): VisualEnvironment {
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  const isMobile = innerWidth < 768;
  const isTouch = matchMedia("(pointer: coarse)").matches;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = nav.connection?.saveData === true;
  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;

  const quality: VisualQuality =
    reduced || saveData || memory <= 2 || (isTouch && cores <= 4)
      ? "low"
      : isMobile || isTouch || innerWidth < 1024 || memory <= 4 || cores <= 6
        ? "balanced"
        : "high";

  return {
    isMobile,
    reduced,
    visible: document.visibilityState === "visible",
    dpr: Math.min(devicePixelRatio || 1, quality === "high" ? 1.8 : quality === "balanced" ? 1.35 : 1),
    quality,
  };
}

function sameEnvironment(a: VisualEnvironment | null, b: VisualEnvironment) {
  return (
    a?.isMobile === b.isMobile &&
    a.reduced === b.reduced &&
    a.visible === b.visible &&
    a.dpr === b.dpr &&
    a.quality === b.quality
  );
}

export function OlfactiveSystem() {
  const [env, setEnv] = useState<VisualEnvironment | null>(null);

  useEffect(() => {
    const update = () => {
      const next = readVisualEnvironment();
      setEnv((current) => (sameEnvironment(current, next) ? current : next));
    };
    const media = [
      matchMedia("(pointer: coarse)"),
      matchMedia("(prefers-reduced-motion: reduce)"),
    ];

    update();
    addEventListener("resize", update, { passive: true });
    document.addEventListener("visibilitychange", update);
    media.forEach((query) => query.addEventListener("change", update));

    return () => {
      removeEventListener("resize", update);
      document.removeEventListener("visibilitychange", update);
      media.forEach((query) => query.removeEventListener("change", update));
    };
  }, []);

  useEffect(() => {
    if (!env) return;
    document.documentElement.dataset.visualQuality = env.quality;
    return () => {
      delete document.documentElement.dataset.visualQuality;
    };
  }, [env]);

  if (!env) return null;

  const galaxyProfile = GALAXY_PROFILES[env.reduced ? "low" : env.quality];
  const staticVisual = env.reduced || env.quality === "low";
  const pointerVisual = !env.reduced && env.quality === "high";

  return (
    <div className="olfactive-system" aria-hidden="true">
      <Galaxy
        className="olfactive-galaxy"
        focal={GALAXY_FOCAL}
        rotation={GALAXY_ROTATION}
        density={galaxyProfile.density}
        glowIntensity={galaxyProfile.glowIntensity}
        starSpeed={galaxyProfile.starSpeed}
        speed={galaxyProfile.speed}
        twinkleIntensity={galaxyProfile.twinkleIntensity}
        rotationSpeed={galaxyProfile.rotationSpeed}
        saturation={0}
        hueShift={0}
        transparent
        autoCenterRepulsion={0}
        disableAnimation={staticVisual}
        mouseInteraction={pointerVisual}
        mouseRepulsion={pointerVisual}
        repulsionStrength={0.7}
      />
      <Canvas
        className="olfactive-instrument"
        /* The original Three.js instrument remains a transparent technical
           layer above Galaxy; critical content stays in HTML. */
        flat
        linear
        dpr={env.dpr}
        camera={{ fov: 50, near: 0.1, far: 500, position: [0, 0, 100] }}
        gl={{
          alpha: true,
          antialias: env.quality === "high",
          powerPreference: env.quality === "high" ? "high-performance" : "default",
        }}
        frameloop={staticVisual || !env.visible ? "demand" : "always"}
        onCreated={({ gl }) => gl.setClearColor(0x030303, 0)}
      >
        <fogExp2 attach="fog" args={["#030303", env.quality === "high" ? 0.011 : 0.01]} />
        <InstrumentLayer isMobile={env.isMobile} parallax={pointerVisual} />
      </Canvas>
    </div>
  );
}
