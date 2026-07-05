import type { Product } from "@/lib/products";

/* Abstract molecular map — non-literal, monochrome. Node/edge
   geometry is fixed; labels come from product.molecules. */
const N: [number, number][] = [
  [62, 42],
  [152, 24],
  [238, 66],
  [266, 152],
  [194, 216],
  [92, 208],
  [30, 126],
  [150, 128],
];
const E: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 0],
  [7, 0],
  [7, 2],
  [7, 4],
  [7, 6],
  [7, 1],
];

export function MoleculeMap({ product: p }: { product: Product }) {
  const L = p.molecules;
  return (
    <svg className="mol" viewBox="-45 0 390 252" aria-label="Abstract molecular map">
      {E.map(([a, b], i) => (
        <line key={i} x1={N[a][0]} y1={N[a][1]} x2={N[b][0]} y2={N[b][1]} />
      ))}
      {N.map(([x, y], i) => {
        const core = i === 7;
        const anchor = core ? "middle" : x < 150 ? "end" : "start";
        const tx = core ? x : x < 150 ? x - 10 : x + 10;
        const ty = core ? y + 30 : y < 128 ? y - 9 : y + 16;
        return (
          <g key={i}>
            <circle className={core ? "core" : undefined} cx={x} cy={y} r={core ? 6 : 3.2} />
            {core && <circle className="halo" cx={x} cy={y} r={15} />}
            <text x={tx} y={ty} textAnchor={anchor}>
              {L[i] || ""}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
