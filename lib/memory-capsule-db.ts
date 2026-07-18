import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/* Memory capsules — sealed alongside a wear log entry, delivered by
   workers/capsule-cron on its due date (see schema.sql). This module
   only covers the customer-facing side (seal + list); the cron
   Worker has its own copy of the "due" query since it can't import
   server-only Next.js code. */

export type MemoryCapsule = {
  id: string;
  productId: string;
  note: string;
  wornAt: string;
  deliverAt: string;
  delivered: boolean;
};

type CapsuleRow = {
  id: string;
  product_id: string;
  note: string;
  worn_at: string;
  deliver_at: string;
  delivered: number;
};

function rowToCapsule(row: CapsuleRow): MemoryCapsule {
  return {
    id: row.id,
    productId: row.product_id,
    note: row.note,
    wornAt: row.worn_at,
    deliverAt: row.deliver_at,
    delivered: !!row.delivered,
  };
}

function db() {
  return getCloudflareContext().env.DB;
}

export async function sealMemoryCapsule(input: {
  customerId: string;
  customerEmail: string;
  productId: string;
  note: string;
  wornAt: string;
  deliverAt: string;
}): Promise<void> {
  const id = `MC-${crypto.randomUUID().slice(0, 10)}`;
  await db()
    .prepare(
      `INSERT INTO memory_capsules (id, customer_id, customer_email, product_id, note, worn_at, deliver_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(id, input.customerId, input.customerEmail, input.productId, input.note, input.wornAt, input.deliverAt)
    .run();
}

export async function getCapsulesForCustomer(customerId: string): Promise<MemoryCapsule[]> {
  const { results } = await db()
    .prepare("SELECT * FROM memory_capsules WHERE customer_id = ? ORDER BY deliver_at ASC")
    .bind(customerId)
    .all<CapsuleRow>();
  return results.map(rowToCapsule);
}

/* ── Admin ────────────────────────────────────────────────────── */

export type CapsuleStats = {
  total: number;
  delivered: number;
  pending: number;
  overdue: number;
};

/* Counts only — note content stays sealed even from the admin, same
   promise made to the customer at seal time. `overdue` is the signal
   that workers/capsule-cron has stopped running (see its README). */
export async function getCapsuleStats(): Promise<CapsuleStats> {
  const row = await db()
    .prepare(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN delivered = 1 THEN 1 ELSE 0 END), 0) AS delivered,
         COALESCE(SUM(CASE WHEN delivered = 0 AND date(deliver_at) >= date('now') THEN 1 ELSE 0 END), 0) AS pending,
         COALESCE(SUM(CASE WHEN delivered = 0 AND date(deliver_at) < date('now') THEN 1 ELSE 0 END), 0) AS overdue
       FROM memory_capsules`
    )
    .first<{ total: number; delivered: number; pending: number; overdue: number }>();
  return {
    total: row?.total ?? 0,
    delivered: row?.delivered ?? 0,
    pending: row?.pending ?? 0,
    overdue: row?.overdue ?? 0,
  };
}
