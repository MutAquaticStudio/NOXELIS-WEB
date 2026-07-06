import type { Product } from "@/lib/products";

type BottleProduct = Pick<Product, "id" | "code" | "name" | "visual" | "imageUrl">;

/* Flacon — monochrome technical render, port of bottleSVG().
   Gradient ids are namespaced per product+context so multiple
   bottles can coexist on one page. Fully deterministic → server.
   Prop type is deliberately narrow (id/code/name/visual/imageUrl only)
   so it also accepts the lightweight CartProduct used client-side.

   When a real photo has been uploaded via /admin (imageUrl set), it
   replaces the generated render — same aspect ratio (120:208) so
   layout doesn't shift between specimens with and without a photo. */
export function BottleArt({
  product: p,
  w = 140,
  ctx = "x",
}: {
  product: BottleProduct;
  w?: number;
  ctx?: string;
}) {
  if (p.imageUrl) {
    return (
      <span className="bottle bottle-photo" style={{ width: w, aspectRatio: "120 / 208" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.imageUrl} alt={`${p.name} flacon`} width={w} loading="lazy" />
      </span>
    );
  }

  const uid = `${p.id}-${ctx}`;
  const lv = p.visual.level;
  const top = (191 - 146 * lv).toFixed(1);
  const fillHeight = (146 * lv).toFixed(1);

  return (
    <svg className="bottle" viewBox="0 0 120 208" width={w} role="img" aria-label={`${p.name} flacon`}>
      <defs>
        <linearGradient id={`lq-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".13" />
          <stop offset="1" stopColor="#fff" stopOpacity=".02" />
        </linearGradient>
        <linearGradient id={`gl-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".16" stopColor="#fff" stopOpacity="0" />
          <stop offset=".84" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity=".07" />
        </linearGradient>
      </defs>
      <rect x="45" y="6" width="30" height="24" fill="rgba(255,255,255,.045)" stroke="rgba(255,255,255,.5)" strokeWidth="1.4" />
      <line x1="45" y1="13" x2="75" y2="13" stroke="rgba(255,255,255,.25)" strokeWidth="1" />
      <rect x="52" y="30" width="16" height="12" fill="none" stroke="rgba(255,255,255,.4)" strokeWidth="1.2" />
      <rect x="30" y="42" width="60" height="152" fill={`url(#gl-${uid})`} stroke="rgba(255,255,255,.6)" strokeWidth="1.5" />
      <rect x="33.5" y={top} width="53" height={fillHeight} fill={`url(#lq-${uid})`} />
      <line x1="33.5" y1={top} x2="86.5" y2={top} stroke="rgba(255,255,255,.35)" strokeWidth=".8" />
      {p.visual.type === "mineral" && (
        <g opacity=".55">
          {Array.from({ length: 14 }, (_, i) => (
            <circle
              key={i}
              cx={38 + ((i * 37) % 44)}
              cy={182 - ((i * 53) % 92)}
              r=".9"
              fill="#fff"
              opacity={(0.2 + ((i * 29) % 50) / 100).toFixed(2)}
            />
          ))}
        </g>
      )}
      {p.visual.type === "voltage" && (
        <polyline
          points="47,168 57,140 51,128 63,102 57,92 67,64"
          fill="none"
          stroke="rgba(255,255,255,.5)"
          strokeWidth="1"
        />
      )}
      {p.visual.type === "smoke" && (
        <path
          d="M60,168 C50,150 72,140 62,120 C55,106 68,96 63,80 C60,70 66,62 62,52"
          fill="none"
          stroke="rgba(255,255,255,.4)"
          strokeWidth="1"
          strokeDasharray="1 3.5"
        />
      )}
      <rect x="38" y="118" width="44" height="40" fill="rgba(0,0,0,.42)" stroke="rgba(255,255,255,.3)" strokeWidth=".8" />
      <text
        x="60"
        y="132"
        textAnchor="middle"
        fontSize="6.4"
        letterSpacing="1.4"
        fill="#CFCFCF"
        fontFamily="'IBM Plex Mono',monospace"
      >
        {p.code}
      </text>
      <g transform="translate(60,145)" stroke="#CFCFCF" fill="none">
        <circle r="5.4" strokeWidth=".9" />
        <line x1="-7.4" y1="7.4" x2="7.4" y2="-7.4" strokeWidth="1" />
      </g>
      <line x1="36" y1="50" x2="36" y2="186" stroke="#fff" strokeOpacity=".14" strokeWidth="1" />
    </svg>
  );
}
