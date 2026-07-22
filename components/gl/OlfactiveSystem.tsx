"use client";

/* The living instrument — port of the prototype's
   OlfactiveSystemBackground(). Atmosphere only: content never
   renders in WebGL. Constants mirror the prototype 1:1.
   Perf rules: dpr clamp (mobile 1.5 / desktop 2), reduced particle
   count on mobile, single static frame under prefers-reduced-motion
   (frameloop="demand"), rAF stops automatically while the tab is
   hidden. */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type Fade = { mat: THREE.Material & { opacity: number }; base: number; amp: number; sp: number; ph: number };
type Spin = { obj: THREE.Object3D; sp: number };
type DustLayer = { points: THREE.Points; mat: THREE.ShaderMaterial };
type Halo = { sprite: THREE.Sprite; mat: THREE.SpriteMaterial };

type Instrument = {
  dust: DustLayer[];
  halos: Halo[];
  orbit: THREE.Group;
  gauge: THREE.Group;
  fades: Fade[];
  spins: Spin[];
  dotTex: THREE.CanvasTexture;
  haloTex: THREE.CanvasTexture;
};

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

function makeHaloTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,255,255,.2)");
  g.addColorStop(0.18, "rgba(255,255,255,.075)");
  g.addColorStop(0.5, "rgba(255,255,255,.018)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

const DUST_VERT = `
  attribute float aSeed; varying float vA;
  uniform float uTime; uniform float uSize; uniform float uDrift;
  void main(){
    vec3 p = position;
    float t = uTime * .05;
    p.x += sin(t + aSeed * 6.2831) * 4.0 * uDrift * sin(aSeed * 3.7 + 1.0);
    p.y += cos(t * .8 + aSeed * 9.0) * 3.0 * uDrift;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float tw = .55 + .45 * sin(uTime * (.4 + aSeed) + aSeed * 20.0);
    vA = tw;
    gl_PointSize = uSize * tw * (160.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;

const DUST_FRAG = `
  varying float vA; uniform float uOp;
  void main(){
    float d = length(gl_PointCoord - .5);
    float a = smoothstep(.5, .06, d) * vA * uOp;
    if(a < .012) discard;
    gl_FragColor = vec4(vec3(1.0), a);
  }`;

/* Imperative scene construction, called from an effect — random
   placement and three.js mutation are side effects by nature. */
function buildInstrument(isMobile: boolean): Instrument {
  const fades: Fade[] = [];
  const spins: Spin[] = [];
  const dotTex = makeDotTexture();
  const haloTex = makeHaloTexture();

  /* — particle dust (GPU-drifted, twinkling) — */
  const makeDust = ({
    count,
    depth,
    size,
    opacity,
    drift,
  }: {
    count: number;
    depth: [number, number];
    size: number;
    opacity: number;
    drift: number;
  }): DustLayer => {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 230;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 130;
      pos[i * 3 + 2] = depth[0] + Math.random() * (depth[1] - depth[0]);
      seed[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: size },
        uOp: { value: opacity },
        uDrift: { value: drift },
      },
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
    });
    return { points: new THREE.Points(geo, mat), mat };
  };
  const dust = [
    makeDust({
      count: isMobile ? 260 : 850,
      depth: [-55, 15],
      size: isMobile ? 1.7 : 2.1,
      opacity: 0.5,
      drift: 1,
    }),
    makeDust({
      count: isMobile ? 48 : 180,
      depth: [8, 54],
      size: isMobile ? 1.5 : 2.3,
      opacity: 0.22,
      drift: 1.65,
    }),
  ];
  const halos: Halo[] = [0.56, 0.25].map((opacity) => {
    const mat = new THREE.SpriteMaterial({
      color: 0xffffff,
      map: haloTex,
      transparent: true,
      opacity,
      depthWrite: false,
      depthTest: false,
    });
    return { sprite: new THREE.Sprite(mat), mat };
  });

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

  return { dust, halos, orbit, gauge, fades, spins, dotTex, haloTex };
}

function disposeInstrument(built: Instrument) {
  [...built.dust.map(({ points }) => points), ...built.halos.map(({ sprite }) => sprite), built.orbit, built.gauge].forEach((root) =>
    root.traverse((o) => {
      const obj = o as THREE.Mesh;
      obj.geometry?.dispose();
      const m = obj.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
      else m?.dispose();
    })
  );
  built.dotTex.dispose();
  built.haloTex.dispose();
}

function InstrumentLayer({ isMobile, parallax }: { isMobile: boolean; parallax: boolean }) {
  const { scene, invalidate } = useThree();
  const built = useRef<Instrument | null>(null);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const time = useRef(0);

  useEffect(() => {
    const inst = buildInstrument(isMobile);
    scene.add(...inst.dust.map(({ points }) => points), ...inst.halos.map(({ sprite }) => sprite), inst.orbit, inst.gauge);
    built.current = inst;
    invalidate(); // ensure the one static frame under frameloop="demand"
    return () => {
      scene.remove(...inst.dust.map(({ points }) => points), ...inst.halos.map(({ sprite }) => sprite), inst.orbit, inst.gauge);
      disposeInstrument(inst);
      built.current = null;
    };
  }, [isMobile, scene, invalidate]);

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

    inst.dust.forEach(({ mat }) => (mat.uniforms.uTime.value = t));
    inst.spins.forEach((s) => (s.obj.rotation.z += s.sp * dt));
    inst.fades.forEach((f) => (f.mat.opacity = Math.max(0, f.base + f.amp * Math.sin(t * f.sp + f.ph))));

    /* layout — compose against the actual viewport (world units at z=0) */
    const wh = viewport.height;
    const ww = viewport.width;
    inst.gauge.scale.setScalar((isMobile ? wh * 0.62 : wh * 0.92) / 60);
    inst.gauge.position.set(ww * 0.52, isMobile ? -wh * 0.3 : -wh * 0.04, 0);
    inst.orbit.scale.setScalar((isMobile ? wh * 0.5 : wh * 0.62) / 47);
    inst.orbit.position.set(-ww * 0.52, -wh * 0.16, -8);
    inst.halos[0].sprite.position.set(ww * 0.52, isMobile ? -wh * 0.3 : -wh * 0.04, -14);
    inst.halos[0].sprite.scale.setScalar(isMobile ? wh * 1.06 : wh * 1.44);
    inst.halos[1].sprite.position.set(-ww * 0.46, -wh * 0.2, -16);
    inst.halos[1].sprite.scale.setScalar(isMobile ? wh * 0.7 : wh * 0.92);

    const M = pointer.current;
    M.x += (M.tx - M.x) * 0.04;
    M.y += (M.ty - M.y) * 0.04;
    camera.position.x = M.x * 5;
    camera.position.y = -M.y * 3.2;
    camera.lookAt(0, 0, 0);
  });

  return null;
}

export function OlfactiveSystem() {
  const [env, setEnv] = useState<{
    isMobile: boolean;
    isTouch: boolean;
    reduced: boolean;
    dpr: number;
  } | null>(null);

  useEffect(() => {
    const isMobile = innerWidth < 768;
    // One-time client environment detection: the canvas cannot be
    // server-rendered, so this mount gate is the intended pattern.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEnv({
      isMobile,
      isTouch: matchMedia("(pointer: coarse)").matches,
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
      dpr: Math.min(devicePixelRatio || 1, isMobile ? 1.5 : 2),
    });
  }, []);

  if (!env) return null;

  return (
    <Canvas
      aria-hidden
      /* prototype ran three r128 pre-color-management: no tone
         mapping, linear output. flat+linear reproduces that exact
         brightness for the low-opacity white line work. */
      flat
      linear
      dpr={env.dpr}
      camera={{ fov: 50, near: 0.1, far: 500, position: [0, 0, 100] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      frameloop={env.reduced ? "demand" : "always"}
      style={{ position: "fixed", inset: 0, zIndex: 0 }}
    >
      <color attach="background" args={["#030303"]} />
      <fogExp2 attach="fog" args={["#030303", 0.01]} />
      <InstrumentLayer isMobile={env.isMobile} parallax={!env.reduced && !env.isTouch} />
    </Canvas>
  );
}
