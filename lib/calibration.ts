import type { Product } from "./products";

/* CALIBRATION — the visitor operates the same three engineering axes
   used to define every specimen (profile.projection/longevity/volatility,
   each 0–1) instead of answering a marketing quiz. Match % is a plain
   normalized Euclidean distance over that 3-dimensional space: honest,
   reproducible, and cheap enough to run client-side against the full
   catalog on every slider move. */

export type CalibrationInput = {
  projection: number;
  longevity: number;
  volatility: number;
};

export type CalibrationResult = {
  product: Product;
  matchPct: number;
  deltas: { projection: number; longevity: number; volatility: number };
};

const MAX_DISTANCE = Math.sqrt(3); // each axis in [0,1], worst case all three maximally off

export function matchProduct(input: CalibrationInput, product: Product): CalibrationResult {
  const deltas = {
    projection: product.profile.projection - input.projection,
    longevity: product.profile.longevity - input.longevity,
    volatility: product.profile.volatility - input.volatility,
  };
  const distance = Math.sqrt(deltas.projection ** 2 + deltas.longevity ** 2 + deltas.volatility ** 2);
  const matchPct = Math.max(0, 100 * (1 - distance / MAX_DISTANCE));
  return { product, matchPct, deltas };
}

export function calibrate(input: CalibrationInput, products: Product[]): CalibrationResult[] {
  return products.map((p) => matchProduct(input, p)).sort((a, b) => b.matchPct - a.matchPct);
}

/* Below this, none of the active specimens are a confident enough
   match — the CTA into /bespoke appears instead of a "closest guess". */
export const BESPOKE_MATCH_THRESHOLD = 85;
