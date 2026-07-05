/* The gauge-Ø wordmark — circle + calibration tick ring + diagonal
   slash. buildTicks is pure/deterministic, so this stays a server
   component (deliberate deviation from PORT_PLAN's "client
   component" wording — identical output, no hydration risk,
   less client JS). */

type Tick = { x1: string; y1: string; x2: string; y2: string; opacity: number };

function buildTicks(
  cx: number,
  cy: number,
  rIn: number,
  rOut: number,
  count: number,
  majorEvery = 5,
  majorExtra = 3.5
): Tick[] {
  const ticks: Tick[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const major = i % majorEvery === 0;
    const r1 = major ? rIn - majorExtra : rIn;
    ticks.push({
      x1: (cx + Math.cos(a) * r1).toFixed(1),
      y1: (cy + Math.sin(a) * r1).toFixed(1),
      x2: (cx + Math.cos(a) * rOut).toFixed(1),
      y2: (cy + Math.sin(a) * rOut).toFixed(1),
      opacity: major ? 0.95 : 0.5,
    });
  }
  return ticks;
}

const TICKS = buildTicks(60, 60, 34, 37.5, 60, 5, 3.5);

export function GaugeO() {
  return (
    <svg className="logo-o" viewBox="0 0 120 120" aria-hidden="true">
      <circle className="ring" cx="60" cy="60" r="44" />
      <g className="ticks">
        {TICKS.map((t, i) => (
          <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} opacity={t.opacity} />
        ))}
      </g>
      <line x1="60" y1="60" x2="44" y2="37" stroke="#fff" strokeWidth="1.6" opacity=".75" />
      <circle cx="60" cy="60" r="2.4" fill="#fff" />
      <line className="slash" x1="15" y1="105" x2="105" y2="15" />
    </svg>
  );
}
