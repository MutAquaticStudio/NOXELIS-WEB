import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/* Customer-submitted wear observations — self-reported longevity/
   projection on the same 0–1 scale as products.profile, so they're
   directly comparable to the engineered spec on the dossier. */

export type WearLogEntry = {
  id: string;
  customerId: string;
  productId: string;
  wornAt: string;
  observedProjection: number | null;
  observedLongevity: number | null;
  note: string | null;
  createdAt: string;
};

type WearLogRow = {
  id: string;
  customer_id: string;
  product_id: string;
  worn_at: string;
  observed_projection: number | null;
  observed_longevity: number | null;
  note: string | null;
  created_at: string;
};

function rowToEntry(row: WearLogRow): WearLogEntry {
  return {
    id: row.id,
    customerId: row.customer_id,
    productId: row.product_id,
    wornAt: row.worn_at,
    observedProjection: row.observed_projection,
    observedLongevity: row.observed_longevity,
    note: row.note,
    createdAt: row.created_at,
  };
}

function db() {
  return getCloudflareContext().env.DB;
}

export async function addWearLogEntry(input: {
  customerId: string;
  productId: string;
  wornAt: string;
  observedProjection?: number;
  observedLongevity?: number;
  note?: string;
}): Promise<void> {
  const id = `WL-${crypto.randomUUID().slice(0, 10)}`;
  await db()
    .prepare(
      `INSERT INTO wear_logs (id, customer_id, product_id, worn_at, observed_projection, observed_longevity, note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      input.customerId,
      input.productId,
      input.wornAt,
      input.observedProjection ?? null,
      input.observedLongevity ?? null,
      input.note ?? null
    )
    .run();
}

export async function getWearLogsForCustomer(customerId: string): Promise<WearLogEntry[]> {
  const { results } = await db()
    .prepare("SELECT * FROM wear_logs WHERE customer_id = ? ORDER BY worn_at DESC")
    .bind(customerId)
    .all<WearLogRow>();
  return results.map(rowToEntry);
}

/* Minimum sample size before the aggregate is shown on the public
   dossier — a handful of self-reports would be noise, not signal. */
export const MIN_WEAR_LOG_SAMPLE = 5;

export type WearLogAggregate = {
  count: number;
  longevity: { min: number; median: number; max: number } | null;
  projection: { min: number; median: number; max: number } | null;
};

function stats(values: number[]): { min: number; median: number; max: number } | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return { min: sorted[0], median, max: sorted[sorted.length - 1] };
}

export async function getWearLogAggregate(productId: string): Promise<WearLogAggregate> {
  const { results } = await db()
    .prepare("SELECT observed_projection, observed_longevity FROM wear_logs WHERE product_id = ?")
    .bind(productId)
    .all<{ observed_projection: number | null; observed_longevity: number | null }>();

  const longevity = results.map((r) => r.observed_longevity).filter((v): v is number => v != null);
  const projection = results.map((r) => r.observed_projection).filter((v): v is number => v != null);

  return { count: results.length, longevity: stats(longevity), projection: stats(projection) };
}
